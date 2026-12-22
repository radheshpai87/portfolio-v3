// The server: a 2012 MacBook Pro with its bottom cover off, built from the same layout the traces use.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ACCENT, breathe, clamp, createStage, damp, decal, drawn, fitDistance, fontsOf, glowTexture, grain, instances, keyLight, mesh, mix, rng, roundRect, slab, smooth } from './kit';
import { SERVICES, WIDE as l } from './labLayout';

const LABELS = {
  visitor: ['visitor'], cloudflare: ['cloudflare', 'dns · tls · cdn'], laptop: ['my laptop'],
  cloudflared: ['cloudflared', 'tunnel, dialled out'], tailscale: ['tailscale', 'private wireguard'],
  lab: ['lab_status', 'streams every 2 s'], beszel: ['beszel', 'monitoring'],
};
const OUTSIDE = ['visitor', 'cloudflare', 'laptop'];

export async function createMacbook(canvas, { reduced }) {
  const font = await fontsOf(canvas);
  const U = 100; // drawing units per world unit
  const [vw, vh] = l.view;
  const X = (x) => (x - vw / 2) / U;
  const Z = (y) => (y - vh / 2) / U;
  const S = (n) => n / U;
  const centre = ([x, y, w, h]) => [X(x + w / 2), Z(y + h / 2), S(w), S(h)];

  let state = { open: false, mode: 'all', svc: null, n: {}, live: false, up: '', net: '' };
  let open = reduced ? 1 : 0;
  let pointer = [0, 0];
  let lean = [0, 0];
  let hovered = null;
  let clock = 0;
  let moved = true;
  let lifted = false;
  let printed = '';
  let cpuPrint = '';

  const stage = createStage(canvas, { fov: 24, over: 0.22, product: false, frame });
  const { scene, camera } = stage;
  scene.environmentIntensity = 0.85;
  keyLight(scene, [-7, 9, 4.5], 8.5, 2.1);
  scene.add(new THREE.HemisphereLight(0xdfeaf0, 0x202428, 0.7));
  const root = new THREE.Group();
  scene.add(root);

  // ── materials ──
  const noise = grain(5);
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xc4c7cb, metalness: 1, roughness: 0.46, roughnessMap: noise, bumpMap: noise, bumpScale: 0.25 });
  const aluDark = new THREE.MeshStandardMaterial({ color: 0x4b4e52, metalness: 0.9, roughness: 0.62 });
  const epoxy = () => new THREE.MeshStandardMaterial({ color: 0x121316, metalness: 0, roughness: 0.72, roughnessMap: noise });
  const plastic = new THREE.MeshStandardMaterial({ color: 0x101113, metalness: 0.2, roughness: 0.55 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 1, roughness: 0.28 });
  const copper = new THREE.MeshPhysicalMaterial({ color: 0xc87a4b, metalness: 1, roughness: 0.27, clearcoat: 0.3 });
  const accent = new THREE.Color(ACCENT);
  const dimWire = new THREE.Color(0x1b4552);
  const text = (g, s, x, y, size, color, weight = 500, align = 'center', family = font.mono) => {
    g.font = `${weight} ${size}px ${family}`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(s, x, y);
  };

  // ── machined case ──
  const [sx, sz, sw, sd] = centre(l.shell);
  const wall = S(12);
  const caseH = 0.44;
  const R = S(32);
  const inner = roundRect(sw - wall * 2, sd - wall * 2, R - wall, THREE.Path);
  root.add(mesh(slab(sw, sd, caseH, R, 0.035, inner, 5), alu, sx, -0.1, sz));
  root.add(mesh(slab(sw - 0.02, sd - 0.02, 0.05, R, 0.01), aluDark, sx, -0.1, sz));

  await breathe();

  // ── logic board ──
  const [px, pz, pw, pd] = centre(l.pcb);
  const T = 0.03; // top of the board
  const rand = rng(41);
  const boardArt = drawn(l.pcb[2], l.pcb[3], (g, w, h) => {
    g.fillStyle = '#07151b';
    g.fillRect(0, 0, w, h);
    g.lineWidth = 0.8;
    for (let i = 0; i < (420); i++) {
      let x = rand() * w;
      let y = rand() * h;
      g.strokeStyle = rand() > 0.5 ? '#0d2a35' : '#0a222b';
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        const a = Math.floor(rand() * 8) * (Math.PI / 4);
        const len = (46) * rand();
        g.lineTo((x += Math.cos(a) * len), (y += Math.sin(a) * len));
      }
      g.stroke();
      g.fillStyle = '#5b5033';
      g.beginPath();
      g.arc(x, y, 1.3, 0, 7);
      g.fill();
    }
  }, 2);
  const board = mesh(slab(pw, pd, 0.05, 0.08, 0.006), new THREE.MeshStandardMaterial({ color: 0x07151b, roughness: 0.5, metalness: 0.2 }), px, T - 0.05, pz);
  root.add(board);
  const art = decal(pw - 0.03, pd - 0.03, boardArt);
  art.material.dispose();
  art.material = new THREE.MeshStandardMaterial({ map: boardArt, roughness: 0.38, metalness: 0.25 });
  art.receiveShadow = true;
  art.position.set(px, T + 0.002, pz);
  root.add(art);

  await breathe();

  // ── chips ──
  const chips = {};
  const pins = [];
  const label = (w, h, lines, k) =>
    drawn(w, h, (g) => {
      const big = 16;
      const small = 12.5;
      if (lines[1]) {
        text(g, lines[0], w / 2, h / 2 - small * 0.62, big, '#f1f3f4');
        text(g, lines[1], w / 2, h / 2 + big * 0.68, small, '#a9afb4');
      } else text(g, lines[0], w / 2, h / 2 + 0.5, big, '#f1f3f4');
    }, k);
  const res = 3;
  function chip(key, box, lines, { h = 0.13, y = T, body = epoxy(), legs = false, r = 0.035 } = {}) {
    const [x, z, w, d] = centre(box);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const block = mesh(slab(w, d, h, r, 0.014), body);
    const halo = mesh(slab(w + S(7), d + S(7), 0.014, r + 0.03, 0.003), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0, toneMapped: false }), 0, 0.002, 0, false);
    const face = decal(w, d, label(box[2], box[3], lines, res));
    face.position.y = h + 0.004;
    g.add(block, halo, face);
    root.add(g);
    chips[key] = { g, block, halo, face, base: y, lit: 0, up: 0, tint: body.color.clone() };
    if (legs) {
      const count = Math.floor(w / 0.11);
      for (let i = 0; i < count; i++) for (const side of [-1, 1]) pins.push({ p: [x - w / 2 + (w / count) * (i + 0.5), y + 0.025, z + side * (d / 2 + 0.018)] });
    }
    return chips[key];
  }
  const sub = (k) => (LABELS[k]);
  for (const k of OUTSIDE) chip(k, l.parts[k], sub(k), { h: 0.1, y: 0.1, r: 0.09, body: new THREE.MeshPhysicalMaterial({ color: 0x0b1216, metalness: 0.2, roughness: 0.18, clearcoat: 1 }) });
  // the radios sit under a pressed steel shield, like the AirPort card
  for (const k of ['cloudflared', 'tailscale']) chip(k, l.parts[k], sub(k), { h: 0.17, body: new THREE.MeshStandardMaterial({ color: 0x34383d, metalness: 0.95, roughness: 0.42, roughnessMap: noise }) });
  for (const k of ['lab', 'beszel']) chip(k, l.parts[k], sub(k), { legs: true });
  for (const s of SERVICES) chip(s.id, l.parts[s.id], [s.name, s.sub], { legs: true, h: 0.15 }).pick = s.id;
  chip('gpu', [890, 72, 120, 108], ['GT 650M', 'graphics'], { h: 0.14 });

  await breathe();

  // SSD blade with its flash chips
  const [dx, dz, dw, dd] = centre(l.ssd);
  root.add(mesh(slab(dw, dd, 0.05, 0.05, 0.008), new THREE.MeshStandardMaterial({ color: 0x0b2b38, roughness: 0.42, metalness: 0.3 }), dx, T + 0.03, dz));
  for (const s of SERVICES) {
    if (s.db) chip(`db:${s.id}`, l.db[s.id], [s.db, s.name], { y: T + 0.08, h: 0.1 });
    if (s.bak) chip(`bak:${s.id}`, l.bak[s.id], ['backup', 'nightly, encrypted'], { y: T + 0.08, h: 0.1 });
  }
  root.add(instances(new THREE.BoxGeometry(0.034, 0.05, 0.06), steel, pins));

  await breathe();

  // RAM
  const [rx, ry, cols, rw, rh, rdx, rdy] = l.ram;
  const ram = Array.from({ length: 12 }, (_, i) => {
    const [x, z, w, d] = centre([rx + (i % cols) * rdx, ry + Math.floor(i / cols) * rdy, rw, rh]);
    root.add(mesh(slab(w, d, 0.09, 0.015, 0.008), epoxy(), x, T, z));
    const bar = mesh(new THREE.BoxGeometry(w * 0.6, 0.006, d * 0.16), new THREE.MeshBasicMaterial({ color: 0x24282b, toneMapped: false }), x, T + 0.092, z, false);
    root.add(bar);
    return bar;
  });

  // CPU: green substrate, polished die
  const [ux, uz, uw, ud] = centre(l.parts.cpu);
  root.add(mesh(slab(uw, ud, 0.06, 0.03, 0.008), new THREE.MeshStandardMaterial({ color: 0x0f4a35, roughness: 0.45, metalness: 0.15 }), ux, T, uz));
  const die = new THREE.MeshPhysicalMaterial({ color: 0x4c565e, metalness: 1, roughness: 0.2, clearcoat: 0.6 });
  root.add(mesh(slab(uw * 0.8, ud * 0.66, 0.05, 0.015, 0.008), die, ux, T + 0.06, uz - ud * 0.08));
  const cpuArt = drawn(l.parts.cpu[2], l.parts.cpu[3], (g, w, h) => {
    const { n } = state;
    text(g, `${Math.round(n.cpu_pct ?? 0)}%`, w / 2, h * 0.33, 40, '#fff', 700);
    text(g, `${n.cpu_temp_c ?? '–'}°C`, w / 2, h * 0.58, 18, '#fff');
    text(g, 'Core i7-3720QM', w / 2, h * 0.88, 12.5, '#b9d8cb');
  }, res);
  const cpuFace = decal(uw, ud, cpuArt);
  cpuFace.position.set(ux, T + 0.116, uz);
  root.add(cpuFace);
  const caps = [];
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) caps.push({ p: [ux + s * uw * 0.45, T + 0.075, uz - ud * 0.4 + (i * ud * 0.8) / 11], s: [0.03, 0.03, 0.05], c: '#b79a6b' });

  await breathe();

  // ── cooling ──
  const rotors = l.fans.map(([fx, fy, fr], fi) => {
    const r = S(fr);
    const g = new THREE.Group();
    g.position.set(X(fx), T, Z(fy));
    const hole = new THREE.Path();
    hole.absarc(0, 0, r * 0.9, 0, Math.PI * 2);
    g.add(mesh(slab(r * 2.12, r * 2.12, 0.2, r * 0.62, 0.02, hole), plastic));
    g.add(mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.02, 48), plastic, 0, 0.012, 0));
    const rotor = new THREE.Group();
    const blade = new THREE.Shape();
    blade.moveTo(r * 0.28, 0);
    blade.quadraticCurveTo(r * 0.62, r * 0.02, r * 0.86, r * 0.3);
    blade.lineTo(r * 0.845, r * 0.325);
    blade.quadraticCurveTo(r * 0.6, r * 0.055, r * 0.28, r * 0.03);
    const bg = new THREE.ExtrudeGeometry(blade, { depth: 0.11, bevelEnabled: false, curveSegments: 8 });
    bg.rotateX(-Math.PI / 2);
    const vane = new THREE.MeshStandardMaterial({ color: 0x5a5f66, metalness: 0.35, roughness: 0.42 });
    rotor.add(instances(bg, vane, Array.from({ length: 31 }, (_, i) => ({ p: [0, 0.035, 0], r: (i * Math.PI * 2) / 31 }))));
    rotor.add(mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.32, 0.16, 40), plastic, 0, 0.1, 0));
    rotor.add(mesh(new THREE.CylinderGeometry(r * 0.2, r * 0.2, 0.006, 40), vane, 0, 0.182, 0));
    g.add(rotor);
    root.add(g);
    {
      root.add(instances(new THREE.BoxGeometry(0.012, 0.17, 0.3), steel, Array.from({ length: 44 }, (_, i) => ({ p: [X(fx) - r + (i * r * 2) / 43, T + 0.09, Z(43)] }))));
    }
    return { rotor, dir: fi ? -1 : 1 };
  });
  {
    const pipe = (pts, rad) => {
      const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(X(x), 0, Z(y))), false, 'catmullrom', 0.2);
      const m = mesh(new THREE.TubeGeometry(c, 90, rad, 12), copper, 0, T + 0.2, 0);
      m.scale.y = 0.55;
      root.add(m);
    };
    pipe([[300, 38], [600, 38], [1000, 38], [1340, 38]], 0.07);
    pipe([[300, 51], [660, 51], [735, 56], [805, 56], [880, 51], [1340, 51]], 0.055);
  }

  await breathe();

  // ── small parts, scattered where nothing else sits ──
  const keepOut = [...Object.values(l.parts), ...([[890, 72, 120, 108], [1040, 56, 135, 160], [280, 20, 1080, 44]]), l.ssd];
  const segs = l.routes.flatMap((r) => r.pts.slice(1).map((q, i) => [r.pts[i], q]));
  const near = (x, y) =>
    segs.some(([a, b]) => {
      const vx = b[0] - a[0];
      const vy = b[1] - a[1];
      const t = clamp(((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1));
      return Math.hypot(x - a[0] - vx * t, y - a[1] - vy * t) < (9);
    });
  const m = 11;
  const smd = [];
  const ends = [];
  const cans = [];
  for (let i = 0; i < (2600); i++) {
    const x = l.pcb[0] + 10 + rand() * (l.pcb[2] - 20);
    const y = l.pcb[1] + 10 + rand() * (l.pcb[3] - 20);
    if (keepOut.some(([a, b, w, h]) => x > a - m && x < a + w + m && y > b - m && y < b + h + m)) continue;
    if (l.fans.some(([a, b, r]) => Math.max(Math.abs(x - a), Math.abs(y - b)) < r * 1.12 + 4)) continue;
    if (near(x, y)) continue;
    const turn = rand() > 0.5;
    const p = [X(x), T + 0.02, Z(y)];
    if (rand() > 0.965) cans.push({ p: [p[0], T + 0.04, p[2]] });
    else {
      const len = 0.045 + rand() * 0.03;
      smd.push({ p, s: turn ? [len, 0.03, 0.032] : [0.032, 0.03, len], c: ['#a98a5c', '#1a1b1d', '#6d5a3f', '#22252a'][Math.floor(rand() * 4)] });
      for (const e of [-1, 1]) ends.push({ p: turn ? [p[0] + (e * len) / 2, p[1], p[2]] : [p[0], p[1], p[2] + (e * len) / 2], s: turn ? [0.012, 0.032, 0.034] : [0.034, 0.032, 0.012] });
    }
  }
  const unit = new THREE.BoxGeometry(1, 1, 1);
  root.add(instances(unit, new THREE.MeshStandardMaterial({ roughness: 0.55 }), [...smd, ...caps]));
  root.add(instances(unit, steel, ends));
  if (cans.length) root.add(instances(slab(0.13, 0.13, 0.07, 0.02, 0.01), new THREE.MeshStandardMaterial({ color: 0x55595e, metalness: 0.7, roughness: 0.45 }), cans));

  await breathe();

  // ── battery ──
  const [bx, by, bn, bw, bdx, bh] = l.cells;
  const cell = new THREE.MeshPhysicalMaterial({ color: 0x131417, metalness: 0, roughness: 0.6, clearcoat: 0.15, clearcoatRoughness: 0.6 });
  const cells = Array.from({ length: bn }, (_, i) => {
    const [x, z, w, d] = centre([bx + i * bdx, by, bw, bh]);
    root.add(mesh(slab(w, d, 0.24, 0.09, 0.05, null, 6), cell, x, -0.05, z));
    const face = decal(w, d, drawn(bw, bh, (g, cw, ch) => {
      const { n, live, up, net } = state;
      const rows = [
            [`battery${live && n.battery_pct != null ? ` ${n.battery_pct}%` : ''}`, '788 cycles', '66% health', 'its UPS'],
            ['802.11n Wi-Fi', net],
            ['MacBook Pro 15″', 'Retina, mid-2012', 'Alpine 3.24', 'kernel 6.18 LTS'],
            ['alpine-server', up],
            ['docker 29', `${n.containers ?? '–'} containers`],
          ][i];
      const size = 14;
      rows.forEach((s, k) => text(g, s, cw * 0.1, ch * 0.18 + k * size * 1.6, size, k ? '#a4a9ae' : '#eef0f1', 500, 'left'));
      if (i === (3)) {
        g.fillStyle = live ? '#3fd17a' : '#55595e';
        g.beginPath();
        g.arc(cw * 0.89, ch * 0.18, 5, 0, 7);
        g.fill();
      }
      const fill = clamp(((n.battery_pct ?? 100) / 100) * bn - i);
      g.fillStyle = '#2a2d31';
      g.fillRect(cw * 0.1, ch * 0.88, cw * 0.8, 4);
      g.fillStyle = ACCENT;
      g.fillRect(cw * 0.1, ch * 0.88, cw * 0.8 * fill, 4);
    }, res));
    face.position.set(x, 0.195, z);
    root.add(face);
    return face.material.map;
  });

  {
    const note = (box, lines) => {
      const [x, z, w, d] = centre(box);
      const f = decal(w, d, drawn(box[2], box[3], (g, a, b) => lines().forEach((s, i, all) => text(g, s, a / 2, b / 2 + (i - (all.length - 1) / 2) * 19, 13, '#b4bcc1')), res));
      f.position.set(x, T + 0.09, z);
      root.add(f);
      return f.material.map;
    };
    note([1170, 420, 176, 60], () => ['512 GB Apple SSD', 'databases + backups']);
    cells.push(note([1040, 188, 136, 26], () => [`${((state.n.mem_used_kb ?? 0) / 1048576).toFixed(1)} of 8 GB`]));
  }

  await breathe();

  // ── traces and the requests running along them ──
  const WY = T + 0.012;
  const glow = glowTexture();
  const dot = new THREE.CapsuleGeometry(0.02, 0.16, 4, 8);
  dot.rotateZ(Math.PI / 2);
  const routes = l.routes.map((r, i) => {
    const pts = r.pts.map(([x, y]) => [X(x), Z(y)]);
    const parts = [];
    const lens = [0];
    for (let k = 1; k < pts.length; k++) {
      const [a, b] = [pts[k - 1], pts[k]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      lens.push(lens[k - 1] + len);
      const g = new THREE.BoxGeometry(len + 0.02, 0.008, 0.026);
      g.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0]));
      g.translate((a[0] + b[0]) / 2, WY + i * 0.0004, (a[1] + b[1]) / 2);
      parts.push(g);
    }
    const line = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ color: dimWire.clone(), toneMapped: false, transparent: true }));
    parts.forEach((g) => g.dispose());
    const bolt = new THREE.Mesh(dot, new THREE.MeshBasicMaterial({ color: 0xe6faff, toneMapped: false }));
    const halo = decal(0.6, 0.36, glow, { blending: THREE.AdditiveBlending });
    bolt.add(halo);
    root.add(line, bolt);
    return { ...r, pts, lens, line, bolt, at: i * 1.37, lit: 0 };
  });

  await breathe();

  // ── bottom cover ──
  const cover = new THREE.Group();
  const coverAlu = alu.clone();
  const rubber = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.85 });
  const etch = decal(sw, sd, drawn(l.shell[2], l.shell[3], (g, w, h) => {
    text(g, 'alpine-server', w / 2, h / 2 - (8), 42, '#54585d', 700);
    text(g, 'MacBook Pro, mid-2012', w / 2, h / 2 + (30), 17, '#5d6166');
  }, 1.6));
  etch.position.y = 0.083;
  cover.add(mesh(slab(sw, sd, 0.08, R, 0.03, null, 5), coverAlu), etch);
  for (const fx of [-0.41, 0.41]) for (const fy of [-0.39, 0.39]) cover.add(mesh(new THREE.CylinderGeometry(S(25), S(28), 0.06, 40), rubber, sw * fx, 0.1, sd * fy));
  const headArt = drawn(32, 32, (g) => {
    g.translate(16, 16);
    g.fillStyle = '#26282b';
    for (let i = 0; i < 5; i++) {
      g.rotate((Math.PI * 2) / 5);
      g.beginPath();
      g.arc(0, 5, 4, 0, 7);
      g.fill();
    }
  }, 2);
  const screws = [];
  const inset = S(17);
  for (const f of [-0.47, -0.16, 0.16, 0.47]) for (const s of [-1, 1]) screws.push([sw * f, s * (sd / 2 - inset)]);
  for (const s of [-1, 1]) screws.push([s * (sw / 2 - inset), 0]);
  const sr = S(8);
  const screwMeshes = screws.map(([x, z]) => {
    const g = new THREE.Group();
    g.position.set(x, 0.08, z);
    const hd = decal(sr * 1.8, sr * 1.8, headArt);
    hd.position.y = 0.016;
    g.add(mesh(new THREE.CylinderGeometry(sr, sr, 0.03, 24), steel), mesh(new THREE.CylinderGeometry(sr * 0.45, sr * 0.4, 0.2, 12), steel, 0, -0.1, 0), hd);
    cover.add(g);
    return g;
  });
  root.add(cover);
  const coverMats = [];
  cover.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material === steel) o.material = coverMats.steel ??= steel.clone();
    if (!coverMats.includes(o.material)) coverMats.push(o.material);
  });

  await breathe();

  // ── camera ──
  const corners = [];
  for (const x of [Math.min(X(0), sx - sw / 2), Math.max(X(vw), sx + sw / 2)]) for (const z of [Z(0), Z(vh)]) corners.push(new THREE.Vector3(x, 0.3, z));
  const lookAt = new THREE.Vector3(0, 0, 0);
  const dir = new THREE.Vector3();
  let fitKey = '';
  let dist = 20;

  function frame(dt) {
    const target = state.open ? 1 : 0;
    open = reduced ? target : clamp(open + Math.sign(target - open) * dt * 0.45);
    if (Math.abs(target - open) < 0.01) open = target;
    clock += dt;
    stage.shadows = open !== target || moved || lifted;
    moved = open !== target;
    lifted = false;
    lean = lean.map((v, i) => damp(v, pointer[i], 5, dt));

    // the camera swings from a low product shot to looking down at the board
    const swing = smooth(open, 0.12, 0.8);
    const tilt = mix(0.92, 0.34, swing) + lean[1] * 0.12;
    dir.set(0, Math.cos(tilt), Math.sin(tilt));
    const key = camera.aspect.toFixed(3);
    if (key !== fitKey) {
      fitKey = key;
      const d = new THREE.Vector3(0, Math.cos(0.34), Math.sin(0.34));
      dist = fitDistance(camera, corners, lookAt, d, 0.99);
    }
    camera.position.copy(lookAt).addScaledVector(dir, dist * mix(1.12, 1, swing));
    camera.lookAt(lookAt);
    root.rotation.y = mix(0.42, 0, swing) + lean[0] * 0.13;
    root.position.x = mix(-0.7, 0, swing);

    // screws out, then the cover lifts and swings away
    screwMeshes.forEach((s, i) => {
      const t = smooth(open, 0.02 + i * 0.012, 0.2 + i * 0.012);
      s.position.y = 0.08 + t * 0.75;
      s.rotation.y = -t * 14;
    });
    const lift = smooth(open, 0.26, 0.92);
    cover.position.set(sx + lift * 1.6, caseH - 0.1 + lift * 5.2, sz - lift * 5);
    cover.rotation.set(lift * 0.85, 0, -lift * 0.22);
    const fade = 1 - smooth(open, 0.55, 0.86);
    cover.visible = fade > 0.01;
    for (const cm of coverMats) {
      cm.transparent = cm.isMeshBasicMaterial || fade < 1;
      cm.opacity = fade;
    }
    for (const k of OUTSIDE) chips[k].g.scale.setScalar(Math.max(0.001, smooth(open, 0.45, 0.75)));

    // fans follow the CPU temperature, the die warms up with it
    const temp = state.n.cpu_temp_c ?? 60;
    if (!reduced) rotors.forEach(({ rotor, dir: d }) => (rotor.rotation.y -= d * dt * (3 + Math.max(0, temp - 45) * 0.16)));
    die.color.set(0x4c565e).lerp(new THREE.Color(0xff5a3c), clamp((temp - 72) / 40));

    const active = (r) => (state.svc ? r.id === state.svc || r.svc === state.svc : state.mode === 'all' || r.mode === state.mode);
    const lit = new Set();
    const power = smooth(open, 0.6, 0.95);
    for (const r of routes) {
      const on = active(r);
      if (on) r.parts.forEach((q) => lit.add(q));
      r.lit = reduced ? +on : damp(r.lit, on ? 1 : 0, 9, dt);
      r.line.material.color.copy(dimWire).lerp(accent, r.lit * power);
      r.line.position.y = r.lit * 0.004;
      // nothing sticks out of the case while the cover is on
      r.line.material.opacity = smooth(open, 0.45, 0.75);
      r.line.visible = r.line.material.opacity > 0;
      r.bolt.visible = on && !reduced && power > 0.5;
      if (r.bolt.visible) {
        const total = r.lens[r.lens.length - 1];
        const at = ((clock + r.at) * (2.6)) % (total + 1.2);
        if (at > total) r.bolt.visible = false;
        else {
          let k = 1;
          while (r.lens[k] < at) k++;
          const [a, b] = [r.pts[k - 1], r.pts[k]];
          const t = (at - r.lens[k - 1]) / (r.lens[k] - r.lens[k - 1] || 1);
          r.bolt.position.set(mix(a[0], b[0], t), WY + 0.015, mix(a[1], b[1], t));
          r.bolt.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
        }
      }
    }
    for (const [k, c] of Object.entries(chips)) {
      const on = lit.has(k);
      const picked = c.pick && c.pick === state.svc;
      c.lit = reduced ? +on : damp(c.lit, on ? 1 : 0, 9, dt);
      if (c.up > 0) lifted = true;
      c.up = reduced ? 0 : damp(c.up, c.pick && (c.pick === hovered || picked) ? 1 : 0, 12, dt);
      c.halo.material.opacity = c.lit * power * 0.95;
      c.face.material.color.setScalar(mix(0.62, 1, Math.max(c.lit, c.up)));
      c.block.material.color.copy(c.tint).lerp(accent, picked ? 0.5 : c.up * 0.3);
      c.g.position.y = c.base + c.up * 0.07;
    }
    return !reduced;
  }

  const ray = new THREE.Raycaster();
  const targets = Object.values(chips).filter((c) => c.pick).map((c) => Object.assign(c.block, { pick: c.pick }));
  const hit = (nx, ny) => {
    if (open < 0.9) return null;
    // the canvas is larger than the box the pointer is measured in
    ray.setFromCamera(new THREE.Vector2(nx / 1.44, ny / 1.44), camera);
    return ray.intersectObjects(targets, false)[0]?.object.pick ?? null;
  };

  await stage.warm();

  return {
    set(next) {
      state = { ...state, ...next };
      const print = JSON.stringify([state.n.cpu_pct, state.n.cpu_temp_c]);
      if (print !== cpuPrint) cpuArt.redraw();
      cpuPrint = print;
      const text = JSON.stringify([state.n.battery_pct, state.n.containers, Math.round((state.n.mem_used_kb ?? 0) / 104858), state.live, state.up, state.net]);
      if (text !== printed) cells.forEach((t) => t.redraw());
      printed = text;
      const used = (state.n.mem_used_kb ?? 0) / (state.n.mem_total_kb || 1);
      ram.forEach((b, i) => b.material.color.set(i / ram.length < used ? ACCENT : 0x24282b));
      stage.wake();
    },
    point(nx, ny) {
      pointer = reduced ? [0, 0] : [nx, ny];
      hovered = hit(nx, ny);
      return hovered;
    },
    leave() {
      pointer = [0, 0];
      hovered = null;
    },
    focus(id) {
      hovered = id;
      stage.wake();
    },
    hit,
    dispose: stage.dispose,
  };
}
