// Shared pieces for the 3D models: renderer, studio lighting, materials and small geometry helpers.
import * as THREE from 'three';

export const ACCENT = '#0095b6';
export const damp = (v, to, k, dt) => (Math.abs(to - v) < 0.0004 ? to : v + (to - v) * (1 - Math.exp(-k * dt)));
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (v, lo, hi) => {
  const t = clamp((v - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
};

/** Hand the page back a frame, so building a model never freezes scrolling. */
export const breathe = () => new Promise((done) => setTimeout(done, 0));

let queue = Promise.resolve();
/** Models are built one after another, never at once. */
export const inTurn = (job) => {
  const run = queue.then(job);
  queue = run.catch(() => {});
  return run;
};

export function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** A dark photo studio with softboxes: what the metal and glass reflect. */
function studio(renderer, product) {
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20), new THREE.MeshBasicMaterial({ color: 0x0b0c0e, side: THREE.BackSide })));
  const box = (w, h, x, y, z, power, tint = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  if (product) {
    // someone holding the thing: tall softboxes on either side of the camera
    box(9, 5, -2, 9, -4, 5);
    box(3.4, 11, -8, 2, 7, 5);
    box(1.6, 11, 7.5, 1, 7, 4, 0xdcecff);
  } else {
    // looking straight down at a board: keep the light out of its mirror angle
    box(9, 2, 0, 5, -10, 3);
    box(5, 3, -9, 8, 3, 3.4);
    box(12, 8, 0, 11, -3, 0.55);
  }
  box(2, 10, -10, 3, 2, 7);
  box(1.6, 9, 10, 4, -1, 6, 0xdcecff);
  box(8, 2, 2, 5, 10, 2.2);
  box(12, 1.2, 0, -5, 8, 0.7, 0x9fdcec);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const map = pmrem.fromScene(room, 0.03).texture;
  pmrem.dispose();
  room.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
  return map;
}

// One WebGL context draws every model; each stage copies its picture onto its own canvas.
let shared = null;
function claimRenderer() {
  if (!shared) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.debug.checkShaderErrors = false; // asking for errors stalls until the GPU has finished compiling
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.setSize(1, 1, false);
    shared = { renderer, rooms: {}, users: 0 };
  }
  shared.users++;
  return shared;
}
function releaseRenderer() {
  if (--shared.users) return;
  Object.values(shared.rooms).forEach((t) => t.dispose());
  shared.renderer.dispose();
  shared = null;
}

/**
 * Scene + camera + loop. `frame(dt)` returns true while something is still moving; the loop sleeps
 * otherwise, and always sleeps off screen. `over` draws beyond the box so parts can fly out of it.
 */
export function createStage(canvas, { fov = 26, over = 0, product = true, frame }) {
  const host = claimRenderer();
  const { renderer } = host;
  const out = canvas.getContext('2d');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);

  let raf = 0;
  let last = 0;
  let visible = false;
  let ready = false;
  let dead = false;

  const draw = () => {
    const { width: w, height: h } = canvas;
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x < w || size.y < h) renderer.setSize(Math.max(size.x, w), Math.max(size.y, h), false);
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.setScissorTest(true);
    renderer.shadowMap.needsUpdate = stage.shadows;
    renderer.render(scene, camera);
    out.clearRect(0, 0, w, h);
    out.drawImage(renderer.domElement, 0, renderer.domElement.height - h, w, h, 0, 0, w, h);
  };
  const tick = (now) => {
    raf = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    const more = frame(dt);
    draw();
    if (more) wake();
    else last = 0;
  };
  const wake = () => {
    if (!raf && ready && visible && !dead) raf = requestAnimationFrame(tick);
  };
  const resize = () => {
    const w = canvas.parentElement.clientWidth;
    const h = canvas.parentElement.clientHeight;
    if (!w || !h) return;
    const k = Math.min(window.devicePixelRatio || 1, 1.75) * (1 + over * 2);
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, -w * over, -h * over, w * (1 + over * 2), h * (1 + over * 2));
    camera.updateProjectionMatrix();
    if (ready && !dead) {
      frame(0);
      draw();
    }
  };
  const ro = new ResizeObserver(resize);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!visible) last = 0;
    wake();
  });

  const stage = {
    scene, camera, wake,
    shadows: true, // redraw shadows with the next frame
    /** Compile shaders and upload textures a little at a time, then draw once and fade in. */
    async warm() {
      const room = product ? 'product' : 'board';
      scene.environment = host.rooms[room] ??= studio(renderer, product);
      await breathe();
      resize();
      frame(0);
      await renderer.compileAsync(scene, camera);
      for (const program of [...renderer.info.programs]) {
        if (dead) return;
        program.getUniforms();
        await breathe();
      }
      const maps = new Set();
      scene.traverse((o) => {
        for (const m of [o.material].flat().filter(Boolean)) for (const v of Object.values(m)) if (v?.isTexture) maps.add(v);
      });
      for (const t of maps) {
        if (dead) return;
        renderer.initTexture(t);
        await breathe();
      }
      if (dead) return;
      draw();
      await breathe();
      ready = true;
      canvas.classList.add('is-ready');
      ro.observe(canvas.parentElement);
      io.observe(canvas.parentElement);
    },
    dispose() {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.shadow?.map?.dispose();
        for (const m of [o.material].flat().filter(Boolean)) {
          for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
          m.dispose();
        }
      });
      releaseRenderer();
    },
  };
  return stage;
}

export function keyLight(scene, [x, y, z], size, power = 2.2) {
  const l = new THREE.DirectionalLight(0xffffff, power);
  l.position.set(x, y, z);
  l.castShadow = true;
  l.shadow.mapSize.set(2048, 2048);
  l.shadow.radius = 4;
  l.shadow.bias = -0.0004;
  l.shadow.normalBias = 0.012;
  Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 40 });
  scene.add(l);
  return l;
}

/** Distance along `dir` at which every point fits inside `fill` of the frame. */
export function fitDistance(camera, points, target, dir, fill = 0.98) {
  const probe = new THREE.PerspectiveCamera(camera.fov, camera.aspect, 0.1, 200);
  const v = new THREE.Vector3();
  let lo = 1;
  let hi = 90;
  for (let i = 0; i < 24; i++) {
    const d = (lo + hi) / 2;
    probe.position.copy(target).addScaledVector(dir, d);
    probe.lookAt(target);
    probe.updateMatrixWorld();
    const ok = points.every((p) => {
      v.copy(p).project(probe);
      return Math.abs(v.x) < fill && Math.abs(v.y) < fill;
    });
    if (ok) hi = d;
    else lo = d;
  }
  return hi;
}

// ── textures ──────────────────────────────────────────────

export function drawn(w, h, draw, scale = 1) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  const ctx = c.getContext('2d');
  const paint = () => {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, h);
    draw(ctx, w, h);
  };
  paint();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  t.redraw = () => {
    paint();
    t.needsUpdate = true;
  };
  return t;
}

/** Fine grain, for bead-blasted metal and moulded plastic. */
export function grain(repeat = 6, lo = 150, hi = 255) {
  const r = rng(7);
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = img.data[i + 1] = img.data[i + 2] = lo + r() * (hi - lo);
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  return t;
}

export function glowTexture() {
  return drawn(64, 64, (g) => {
    const f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, 'rgba(255,255,255,1)');
    f.addColorStop(0.25, 'rgba(120,225,250,.55)');
    f.addColorStop(1, 'rgba(0,149,182,0)');
    g.fillStyle = f;
    g.fillRect(0, 0, 64, 64);
  });
}

export async function fontsOf(el) {
  const s = getComputedStyle(document.documentElement);
  const mono = getComputedStyle(el).fontFamily;
  const sans = s.getPropertyValue('--f-sans').trim() ? getComputedStyle(document.body).fontFamily : mono;
  await Promise.all([`500 16px ${mono}`, `700 16px ${mono}`, `600 16px ${sans}`].map((f) => document.fonts.load(f))).catch(() => {});
  return { mono, sans };
}

// ── geometry ──────────────────────────────────────────────

export function roundRect(w, h, r, Type = THREE.Shape) {
  const s = new Type();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

/** Rounded slab lying flat, its underside at y = 0. `bevel` softens the edges. */
export function slab(w, d, h, r, bevel = 0.012, hole = null, seg = 3) {
  const s = roundRect(w - bevel * 2, d - bevel * 2, Math.max(0.001, r - bevel));
  if (hole) s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0005, h - bevel * 2), bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 14 });
  g.translate(0, 0, bevel);
  g.rotateX(-Math.PI / 2);
  return g;
}

export function mesh(geometry, material, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

/** A flat picture lying on top of something. */
export function decal(w, d, map, opts = {}) {
  const g = new THREE.PlaneGeometry(w, d);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false, ...opts }));
  m.renderOrder = 2;
  return m;
}

export function instances(geometry, material, list) {
  const m = new THREE.InstancedMesh(geometry, material, list.length);
  const o = new THREE.Object3D();
  list.forEach(({ p, s = [1, 1, 1], r = 0, c }, i) => {
    o.position.set(...p);
    o.scale.set(...s);
    o.rotation.set(0, r, 0);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    if (c) m.setColorAt(i, new THREE.Color(c));
  });
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
