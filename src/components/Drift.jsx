'use client';

import { useEffect, useRef } from 'react';
import { cssVar } from '../theme';

const GLYPHS = ['$', '>_', '{ }', ';', '0x1F', '#', '//', '&&', '~/', '01', '=>', 'ssh', '</>'];
const TAU = Math.PI * 2;
const LINK = 120; // dots closer than this are joined

// far, middle, near: nearer things are bigger, brighter, faster and shift more
const LAYERS = [
  { size: 10, alpha: 0.14, vy: 6, scroll: 0.03, pointer: 5 },
  { size: 13, alpha: 0.24, vy: 11, scroll: 0.08, pointer: 11 },
  { size: 17, alpha: 0.34, vy: 17, scroll: 0.16, pointer: 20 },
];

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const wrap = (v, span) => ((v % span) + span) % span;

/**
 * A quiet layer of motion in the margins around the terminal window: symbols and linked dots
 * at three depths, the odd signal rising, and a soft glow near the pointer.
 * It sits behind the page, so the window covers whatever passes under it.
 */
export default function Drift() {
  const ref = useRef(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv.getContext('2d');
    const wide = window.matchMedia('(min-width: 1000px) and (prefers-reduced-motion: no-preference)');
    const accent = cssVar('--accent') || '#0095b6';
    const font = getComputedStyle(document.body).getPropertyValue('--f-mono') || 'monospace';
    const mouse = { x: -999, y: -999, sx: -999, sy: -999 };
    const eased = { px: 0, py: 0, scroll: 0 };
    let glyphs = [];
    let dots = [];
    let signals = [];
    let nextSignal = 0;
    let raf = 0;
    let last = 0;
    let w = 0;
    let h = 0;
    let margin = 0;

    // Keep to the two margins: everything between is hidden by the window anyway.
    const marginX = () => (Math.random() < 0.5 ? rand(8, margin) : w - rand(8, margin));

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      margin = Math.max(70, (w - 1240) / 2 + 90);
      glyphs = Array.from({ length: Math.round(h / 90) }, (_, i) => ({
        x: marginX(),
        y: rand(0, h),
        g: pick(GLYPHS),
        z: LAYERS[i % 3],
        phase: rand(0, TAU),
        swap: rand(2, 12),
        born: 1,
        blue: Math.random() < 0.45,
      }));
      dots = Array.from({ length: Math.round(h / 26) }, () => ({
        x: marginX(),
        y: rand(0, h),
        vx: rand(-4, 4),
        vy: rand(-9, -3),
        r: rand(0.8, 2),
        phase: rand(0, TAU),
      }));
      signals = [];
    };

    // where something is drawn: its own place, shifted by scroll and pointer for depth
    const place = (x, y, z) => [x + eased.px * z.pointer, wrap(y - eased.scroll * z.scroll + 30, h + 60) - 30 + eased.py * z.pointer];
    const edge = (y) => Math.max(0, Math.min(1, y / (h * 0.15), (h - y) / (h * 0.15)));
    const near = (x, y) => Math.max(0, 1 - Math.hypot(x - mouse.sx, y - mouse.sy) / 170);

    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      const t = now / 1000;
      const k = 1 - Math.pow(0.02, dt); // frame-rate independent easing
      eased.px += ((mouse.x < 0 ? 0 : mouse.x / w - 0.5) - eased.px) * k;
      eased.py += ((mouse.y < 0 ? 0 : mouse.y / h - 0.5) - eased.py) * k;
      eased.scroll += (window.scrollY - eased.scroll) * k;
      mouse.sx += (mouse.x - mouse.sx) * k;
      mouse.sy += (mouse.y - mouse.sy) * k;
      ctx.clearRect(0, 0, w, h);

      // glow around the pointer
      if (mouse.x >= 0) {
        const glow = ctx.createRadialGradient(mouse.sx, mouse.sy, 0, mouse.sx, mouse.sy, 190);
        glow.addColorStop(0, accent + '22');
        glow.addColorStop(1, accent + '00');
        ctx.globalAlpha = 1;
        ctx.fillStyle = glow;
        ctx.fillRect(mouse.sx - 190, mouse.sy - 190, 380, 380);
      }

      // linked dots
      const points = dots.map((d) => {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.y < -20) Object.assign(d, { y: h + 20, x: marginX() });
        const [x, y] = place(d.x, d.y, LAYERS[1]);
        return { x, y, a: edge(y), d };
      });
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        for (let j = i + 1; j < points.length; j++) {
          const q = points[j];
          const dist = Math.hypot(p.x - q.x, p.y - q.y);
          if (dist > LINK) continue;
          ctx.globalAlpha = (1 - dist / LINK) * 0.22 * Math.min(p.a, q.a) * (1 + near(p.x, p.y) * 2);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }
      ctx.fillStyle = accent;
      for (const p of points) {
        ctx.globalAlpha = p.a * (0.3 + 0.2 * Math.sin(t * 1.4 + p.d.phase) + near(p.x, p.y) * 0.5);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.d.r * (1 + near(p.x, p.y)), 0, TAU);
        ctx.fill();
      }

      // symbols
      for (const b of glyphs) {
        b.y -= b.z.vy * dt;
        if (b.y < -30) Object.assign(b, { y: h + 30, x: marginX() });
        b.swap -= dt;
        if (b.swap <= 0) Object.assign(b, { g: pick(GLYPHS), swap: rand(5, 14), born: 0 });
        b.born = Math.min(1, b.born + dt * 1.6);
        const [x, y] = place(b.x + Math.sin(t * 0.45 + b.phase) * 10, b.y, b.z);
        const lit = near(x, y);
        ctx.globalAlpha = edge(y) * b.born * Math.min(0.85, b.z.alpha * (0.8 + 0.25 * Math.sin(t * 0.9 + b.phase)) + lit * 0.45);
        ctx.fillStyle = b.blue || lit > 0.3 ? accent : '#f3f3f1';
        ctx.font = `${b.z.size * (1 + lit * 0.18)}px ${font}`;
        ctx.fillText(b.g, x, y + (1 - b.born) * 6);
      }

      // now and then a signal travels up a margin, trailing light
      if (t > nextSignal) {
        nextSignal = t + rand(0.9, 2.6);
        signals.push({ x: marginX(), y: h + 10, v: rand(150, 300), len: rand(70, 160) });
      }
      signals = signals.filter((sig) => sig.y + sig.len > 0);
      for (const sig of signals) {
        sig.y -= sig.v * dt;
        const trail = ctx.createLinearGradient(0, sig.y, 0, sig.y + sig.len);
        trail.addColorStop(0, accent);
        trail.addColorStop(1, accent + '00');
        ctx.globalAlpha = 0.55 * Math.max(0.2, edge(sig.y));
        ctx.fillStyle = trail;
        ctx.fillRect(sig.x, sig.y, 1.5, sig.len);
        ctx.beginPath();
        ctx.fillStyle = accent;
        ctx.arc(sig.x + 0.75, sig.y, 2, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      if (mouse.x < 0) Object.assign(mouse, { sx: e.clientX, sy: e.clientY });
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const onLeave = () => Object.assign(mouse, { x: -999, y: -999, sx: -999, sy: -999 });

    // requestAnimationFrame already pauses in hidden tabs.
    const start = () => {
      cancelAnimationFrame(raf);
      size();
      cv.classList.toggle('is-on', wide.matches);
      if (!wide.matches) return ctx.clearRect(0, 0, w, h);
      eased.scroll = window.scrollY;
      last = performance.now();
      raf = requestAnimationFrame(draw);
    };

    start();
    window.addEventListener('resize', start);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    wide.addEventListener('change', start);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', start);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      wide.removeEventListener('change', start);
    };
  }, []);

  return <canvas ref={ref} className="drift" aria-hidden="true" />;
}
