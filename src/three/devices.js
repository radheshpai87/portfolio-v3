// The laptop and phone I carry. Both sleep until `wake(true)`.
import * as THREE from 'three';
import { ACCENT, breathe, clamp, createStage, damp, decal, drawn, fontsOf, grain, instances, keyLight, mesh, mix, roundRect, slab, smooth } from './kit';

const write = (g, s, x, y, size, color, family, weight = 500, align = 'left') => {
  g.font = `${weight} ${size}px ${family}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(s, x, y);
};
const clockText = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

async function runner(canvas, reduced, opts, build) {
  let want = 0;
  let t = 0;
  let lean = [0, 0];
  let pointer = [0, 0];
  let pose = null;
  const stage = createStage(canvas, {
    ...opts,
    frame(dt) {
      t = reduced ? want : clamp(t + Math.sign(want - t) * dt * 0.85);
      if (Math.abs(want - t) < 0.015) t = want;
      lean = lean.map((v, i) => damp(v, pointer[i], 6, dt));
      pose(t, lean);
      return t !== want || lean.some((v, i) => v !== pointer[i]);
    },
  });
  pose = await build(stage);
  await stage.warm();
  return {
    wake(on) {
      want = on ? 1 : 0;
      if (!on) pointer = [0, 0];
      if (on) pose.refresh?.();
      stage.wake();
    },
    point(x, y) {
      if (reduced) return;
      pointer = [x, y];
      stage.wake();
    },
    dispose: stage.dispose,
  };
}

// ── ROG Zephyrus G16 (35.5 × 24.3 cm; 1 unit = 10 cm) ─────

const ROWS = [
  ['esc', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10', 'f11', 'f12', 'del'].map((k) => [k, 15 / 14]),
  [...'`1234567890-='].map((k) => [k, 1]).concat([['⌫', 2]]),
  [['tab', 1.5], ...[...'QWERTYUIOP[]'].map((k) => [k, 1]), ['\\', 1.5]],
  [['caps', 1.75], ...[..."ASDFGHJKL;'"].map((k) => [k, 1]), ['enter', 2.25]],
  [['shift', 2.25], ...[...'ZXCVBNM,./'].map((k) => [k, 1]), ['shift', 2.75]],
  [['ctrl', 1.25], ['fn', 1], ['⊞', 1], ['alt', 1.25], ['', 5.5], ['alt', 1], ['ctrl', 1], ['←', 1], ['↕', 1], ['→', 1]],
];

export async function createLaptop(canvas, { specs, reduced }) {
  const { mono } = await fontsOf(canvas);
  return runner(canvas, reduced, { fov: 24, over: 0.12 }, async ({ scene, camera }) => {
    keyLight(scene, [-3, 6, 3], 3.4, 1.7);
    const W = 3.55;
    const D = 2.43;
    const noise = grain(8);
    const body = new THREE.MeshPhysicalMaterial({ color: 0x5d6168, metalness: 0.92, roughness: 0.48, roughnessMap: noise, bumpMap: noise, bumpScale: 0.15 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x9a9ea5, metalness: 1, roughness: 0.25 });
    const black = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.6, metalness: 0.1 });
    const root = new THREE.Group();
    scene.add(root);

    // deck
    const H = 0.135;
    root.add(mesh(slab(W, D, H, 0.13, 0.022, null, 5), body));
    root.add(mesh(slab(W - 0.16, D - 0.2, 0.03, 0.1, 0.01), black, 0, -0.022, 0));
    for (const [z, w] of [[-0.75, 0.12], [-0.45, 0.16], [-0.2, 0.09], [-0.02, 0.09]]) for (const s of [-1, 1]) root.add(mesh(new THREE.BoxGeometry(0.012, 0.042, w), black, (s * W) / 2, 0.07, z, false));

    await breathe();
    // keyboard
    const u = 0.191;
    const kw = u * 15;
    const kh = u * 5.62;
    const kz = -0.93;
    root.add(mesh(slab(kw + 0.06, kh + 0.05, 0.006, 0.05, 0.002), black, 0, H - 0.002, kz + kh / 2, false));
    const keys = [];
    const legends = [];
    let z = kz;
    ROWS.forEach((row, r) => {
      const h = r ? u : u * 0.62;
      let x = -kw / 2;
      for (const [k, n] of row) {
        const w = n * u;
        keys.push({ p: [x + w / 2, H + 0.003, z + h / 2], s: [w - 0.026, 1, h - 0.026] });
        legends.push([k, x + w / 2 + kw / 2, z + h / 2 - kz, r]);
        x += w;
      }
      z += h;
    });
    const cap = new THREE.BoxGeometry(1, 0.022, 1);
    cap.translate(0, 0.011, 0);
    root.add(instances(cap, new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.62, roughnessMap: noise }), keys));
    const px = 560;
    const legend = decal(kw, kh, drawn(kw * px, kh * px, (g) => legends.forEach(([k, x, y, r]) => write(g, k, x * px, y * px, k.length > 1 ? (r ? 25 : 22) : 38, '#fff', mono, 500, 'center'))));
    legend.position.set(0, H + 0.027, kz + kh / 2);
    root.add(legend);
    const under = decal(kw + 0.03, kh + 0.03, null, { color: ACCENT, opacity: 0 });
    under.position.set(0, H + 0.0055, kz + kh / 2);
    root.add(under);

    // touchpad, speaker grilles
    root.add(mesh(slab(1.42, 0.86, 0.004, 0.05, 0.0015), trim, 0, H - 0.001, 0.68, false));
    root.add(mesh(slab(1.405, 0.845, 0.005, 0.045, 0.0015), new THREE.MeshPhysicalMaterial({ color: 0x4a4e54, metalness: 0.4, roughness: 0.62 }), 0, H, 0.68, false));
    const grille = drawn(100, 560, (g) => {
      g.fillStyle = '#0c0d0f';
      for (let y = 8; y < 556; y += 12) for (let x = 8; x < 96; x += 12) {
        g.beginPath();
        g.arc(x + (y % 24 ? 0 : 6), y, 3.1, 0, 7);
        g.fill();
      }
    }, 2);
    for (const s of [-1, 1]) {
      const m = decal(0.17, 0.98, grille, { toneMapped: true });
      m.position.set(s * 1.605, H + 0.002, kz + kh / 2);
      root.add(m);
    }

    await breathe();
    // hinge barrel
    const barrel = new THREE.CylinderGeometry(0.045, 0.045, W * 0.78, 24);
    barrel.rotateZ(Math.PI / 2);
    root.add(mesh(barrel, black, 0, H + 0.012, -D / 2 + 0.07));

    // lid
    const lid = new THREE.Group();
    lid.position.set(0, H + 0.012, -D / 2 + 0.07);
    root.add(lid);
    const LD = D - 0.09;
    const LH = 0.055;
    lid.add(mesh(slab(W, LD, LH, 0.13, 0.016, null, 5), body, 0, 0, LD / 2));
    // the diagonal split: thousands of drilled holes on one side of it, plain metal on the other
    const holes = drawn(1420, 936, (g, w, h) => {
      const edge = (y) => w * 0.72 - (y / h) * w * 0.44;
      for (let y = 15, row = 0; y < h - 12; y += 11.4, row++) {
        for (let x = 15 + (row % 2) * 6.5; x < edge(y) - 12; x += 13) {
          const k = clamp((edge(y) - x) / 520);
          g.fillStyle = `hsl(${205 + ((x + y) / 12) % 90} 26% ${8 + 9 * k}%)`;
          g.beginPath();
          g.arc(x, y, 2.7 + 1.1 * k, 0, 7);
          g.fill();
        }
      }
      g.strokeStyle = '#26282c';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(edge(0), 0);
      g.lineTo(edge(h), h);
      g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.28)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(edge(0) + 3, 0);
      g.lineTo(edge(h) + 3, h);
      g.stroke();
    }, 1.6);
    const top = decal(W - 0.05, LD - 0.05, holes, { toneMapped: true });
    top.position.set(0, LH + 0.0015, LD / 2);
    lid.add(top);
    lid.add(mesh(slab(0.5, 0.11, 0.008, 0.012, 0.003), new THREE.MeshPhysicalMaterial({ color: 0xb9bdc4, metalness: 1, roughness: 0.12, iridescence: 0.6 }), 1.36, LH, LD - 0.28));
    const plate = decal(0.48, 0.1, drawn(240, 50, (g) => write(g, 'ROG ZEPHYRUS', 120, 27, 25, '#24272b', mono, 700, 'center'), 2));
    plate.position.set(1.36, LH + 0.0095, LD - 0.28);
    lid.add(plate);

    await breathe();
    // screen: bezel glass, then a Hyprland desktop
    const under90 = (m, y, zz) => {
      m.geometry.rotateX(Math.PI);
      m.position.set(0, y, zz);
      lid.add(m);
      return m;
    };
    const bezel = new THREE.ShapeGeometry(roundRect(W - 0.05, LD - 0.05, 0.11), 10);
    bezel.rotateX(-Math.PI / 2);
    under90(new THREE.Mesh(bezel, new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.22, clearcoat: 1 })), -0.0015, LD / 2);
    const SW = W - 0.17;
    const SD = SW * 0.625;
    const desk = drawn(1600, 1000, (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#04222b');
      bg.addColorStop(0.55, '#063f4e');
      bg.addColorStop(1, '#02090c');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(0,0,0,.72)';
      g.fillRect(0, 0, w, 44);
      write(g, '1  2  3  4', 26, 23, 22, '#cfe9ef', mono);
      write(g, clockText(), w / 2, 23, 22, '#fff', mono, 500, 'center');
      write(g, 'wifi  vol  bat', w - 26, 23, 22, '#cfe9ef', mono, 500, 'right');
      g.fillStyle = 'rgba(3,9,12,.9)';
      g.strokeStyle = ACCENT;
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(34, 78, w - 68, h - 112, 10);
      g.fill();
      g.stroke();
      write(g, '~', 92, 158, 44, '#27c3e6', mono, 700);
      write(g, 'fastfetch', 146, 158, 44, '#fff', mono);
      specs.forEach(([k, v], i) => {
        write(g, k, 92, 268 + i * 86, 44, '#27c3e6', mono, 700);
        write(g, v, 340, 268 + i * 86, 44, '#f3f5f6', mono);
      });
    });
    const screen = under90(decal(SW, SD, desk, { transparent: false, depthWrite: true }), -0.004, LD - 0.055 - SD / 2);
    const spill = new THREE.PointLight(0x3cc8e8, 0, 3, 1.4);
    spill.position.set(0, 0.9, -0.95);
    root.add(spill);

    const target = new THREE.Vector3();
    const pose = (t, lean) => {
      const o = smooth(t, 0, 0.8);
      lid.rotation.x = -o * 1.9;
      screen.material.color.setScalar(smooth(t, 0.62, 0.9));
      const lit = smooth(t, 0.55, 0.85);
      under.material.opacity = lit * 0.65;
      legend.material.color.setScalar(mix(0.5, 1, lit));
      spill.intensity = lit * 0.8;
      root.rotation.y = mix(-0.62, -0.26, o) + lean[0] * 0.16;
      const el = mix(0.66, 0.36, o) + lean[1] * 0.08;
      const d = mix(8.7, 9.7, o);
      target.set(0, mix(0.35, 0.86, o), mix(0, -0.15, o));
      camera.position.set(0, target.y + Math.sin(el) * d, target.z + Math.cos(el) * d);
      camera.lookAt(target);
    };
    pose.refresh = () => desk.redraw();
    return pose;
  });
}

// ── Galaxy S23 Ultra (78.1 × 163.4 × 8.9 mm; 1 unit = 5 cm) ─

export async function createPhone(canvas, { specs, reduced }) {
  const { mono, sans } = await fontsOf(canvas);
  return runner(canvas, reduced, { fov: 22, over: 0.12 }, async ({ scene, camera }) => {
    keyLight(scene, [-4, 5, 7], 3, 2.4);
    const W = 1.562;
    const H = 3.268;
    const D = 0.17;
    const noise = grain(6);
    const frameMat = new THREE.MeshPhysicalMaterial({ color: 0x7a7d83, metalness: 1, roughness: 0.24, clearcoat: 0.4 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xa9adb3, metalness: 1, roughness: 0.18 });
    const black = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.4 });
    const root = new THREE.Group();
    scene.add(root);

    // the rail: rounded over on every edge
    const rail = new THREE.ExtrudeGeometry(roundRect(W - 0.13, H - 0.13, 0.03), { depth: D - 0.13, bevelEnabled: true, bevelSize: 0.065, bevelThickness: 0.065, bevelSegments: 10, curveSegments: 12 });
    rail.translate(0, 0, -(D - 0.13) / 2);
    root.add(mesh(rail, frameMat));
    const pane = (w, h, r, mat) => {
      const g = new THREE.ExtrudeGeometry(roundRect(w, h, r), { depth: 0.002, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.008, bevelSegments: 5, curveSegments: 12 });
      return mesh(g, mat);
    };
    const front = pane(W - 0.09, H - 0.09, 0.06, new THREE.MeshPhysicalMaterial({ color: 0x030304, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }));
    front.position.z = D / 2 - 0.002;
    root.add(front);

    await breathe();
    // buttons on the right rail, antenna lines on all
    const key = (y, h) => root.add(mesh(new THREE.BoxGeometry(0.02, h, 0.055), frameMat, W / 2, y, 0));
    key(0.72, 0.42);
    key(0.26, 0.22);
    for (const y of [1.28, -1.28]) for (const s of [-1, 1]) root.add(mesh(new THREE.BoxGeometry(0.004, 0.02, D * 0.8), black, (s * W) / 2, y, 0, false));
    const usb = new THREE.CapsuleGeometry(0.022, 0.12, 4, 10);
    usb.rotateZ(Math.PI / 2);
    root.add(mesh(usb, black, 0, -H / 2 + 0.01, 0, false));

    await breathe();
    // back: satin glass with five separate lenses
    const back = new THREE.Group();
    back.rotation.y = Math.PI;
    back.position.z = -D / 2 + 0.002;
    root.add(back);
    back.add(pane(W - 0.09, H - 0.09, 0.06, new THREE.MeshPhysicalMaterial({ color: 0x2c2f34, metalness: 0.45, roughness: 0.5, roughnessMap: noise, clearcoat: 0.55, clearcoatRoughness: 0.38 })));
    const optics = drawn(256, 256, (g) => {
      const ring = (r, c) => {
        g.fillStyle = c;
        g.beginPath();
        g.arc(128, 128, r, 0, 7);
        g.fill();
      };
      ring(128, '#040405');
      ring(112, '#17181b');
      ring(107, '#060607');
      ring(82, '#1b1d21');
      ring(78, '#08090b');
      const f = g.createRadialGradient(112, 108, 4, 128, 128, 60);
      f.addColorStop(0, '#8fb4f5');
      f.addColorStop(0.3, '#454c9c');
      f.addColorStop(0.65, '#241845');
      f.addColorStop(1, '#040408');
      ring(56, f);
      ring(24, '#020203');
    }, 1);
    const lens = (x, y, r) => {
      const g = new THREE.Group();
      g.position.set(-W / 2 + x, H / 2 - y, 0.008);
      const lip = new THREE.LatheGeometry([[r, 0], [r, 0.042], [r * 0.985, 0.05], [r * 0.9, 0.052], [r * 0.86, 0.046], [r * 0.85, 0.02]].map(([a, b]) => new THREE.Vector2(a, b)), 64);
      lip.rotateX(Math.PI / 2);
      g.add(mesh(lip, steel));
      const art = new THREE.Mesh(new THREE.CircleGeometry(r * 0.86, 48), new THREE.MeshStandardMaterial({ map: optics, roughness: 0.35 }));
      art.position.z = 0.026;
      const glass = new THREE.Mesh(new THREE.SphereGeometry(r * 2.4, 40, 12, 0, Math.PI * 2, 0, Math.asin(0.86 / 2.4)), new THREE.MeshPhysicalMaterial({ color: 0x8890ff, transparent: true, opacity: 0.16, roughness: 0.02, metalness: 0, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6 }));
      glass.geometry.rotateX(Math.PI / 2);
      glass.position.z = 0.046 - r * 2.4 * Math.cos(Math.asin(0.86 / 2.4));
      g.add(art, glass);
      back.add(g);
    };
    lens(0.305, 0.33, 0.178);
    lens(0.305, 0.77, 0.178);
    lens(0.305, 1.21, 0.178);
    lens(0.69, 0.88, 0.122);
    lens(0.69, 0.33, 0.062);
    const flash = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 32), new THREE.MeshPhysicalMaterial({ color: 0xf2e6c4, roughness: 0.25, clearcoat: 1, emissive: 0x3a3320 }), -W / 2 + 0.69, H / 2 - 0.59, 0.012);
    flash.rotation.x = Math.PI / 2;
    back.add(flash);
    const brand = decal(0.6, 0.12, drawn(300, 60, (g) => write(g, 'SAMSUNG', 150, 32, 38, '#8d9299', sans, 600, 'center'), 2), { toneMapped: true });
    brand.geometry.rotateX(Math.PI / 2);
    brand.position.set(0, -H / 2 + 0.42, 0.0115);
    back.add(brand);

    await breathe();
    // display
    const lock = drawn(720, 1520, (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, w * 0.4, h);
      bg.addColorStop(0, '#0b6f88');
      bg.addColorStop(0.45, '#053947');
      bg.addColorStop(1, '#010608');
      g.fillStyle = bg;
      g.beginPath();
      g.roundRect(0, 0, w, h, 34);
      g.fill();
      g.fillStyle = '#000';
      g.beginPath();
      g.arc(w / 2, 46, 15, 0, 7);
      g.fill();
      write(g, clockText(), w / 2, 232, 168, '#fff', sans, 600, 'center');
      write(g, new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), w / 2, 352, 38, '#d5edf3', sans, 600, 'center');
      specs.forEach(([k, v], i) => {
        const y = 440 + i * 164;
        g.fillStyle = 'rgba(255,255,255,.11)';
        g.beginPath();
        g.roundRect(44, y, w - 88, 142, 30);
        g.fill();
        write(g, k, 80, y + 45, 32, '#7fdcf0', mono);
        write(g, v, 80, y + 95, 46, '#fff', mono);
      });
    });
    const display = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.1, H - 0.12), new THREE.MeshBasicMaterial({ map: lock, transparent: true, opacity: 0, toneMapped: false }));
    display.position.z = D / 2 + 0.0095;
    root.add(display);

    const pose = (t, lean) => {
      const o = smooth(t, 0, 0.85);
      root.rotation.set(mix(0.1, 0.03, o) + lean[1] * -0.1, mix(Math.PI + 0.55, Math.PI * 2 - 0.2, o) + lean[0] * 0.2, mix(-0.09, 0, o));
      display.material.opacity = smooth(t, 0.6, 0.9);
      camera.position.set(0, 0, 9.6);
      camera.lookAt(0, 0, 0);
    };
    pose.refresh = () => lock.redraw();
    return pose;
  });
}
