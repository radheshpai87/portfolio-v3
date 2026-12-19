'use client';

import { useEffect, useRef } from 'react';
import { PORTRAIT, PORTRAIT_COLS, PORTRAIT_RGB } from '../portrait';
import { cssVar } from '../theme';
import { useReducedMotion } from '../hooks';

const ROWS = PORTRAIT.length;
const DOTS = [];
PORTRAIT.forEach((row, y) => {
  for (let x = 0; x < row.length; x++) {
    if (row[x] === ' ') continue;
    const h = PORTRAIT_RGB[y].slice(x * 3, x * 3 + 3);
    const rgb = [0, 1, 2].map((i) => parseInt(h[i], 16) * 17);
    DOTS.push({ x, y, l: +row[x] / 9, rgb });
  }
});

const hexRgb = (hex) => {
  const h = hex.replace('#', '');
  const f = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
};

const ROW_MS = 16; // print speed, top to bottom
const FADE_MS = 380;
const INTRO_MS = ROWS * ROW_MS + FADE_MS;

/**
 * The neofetch "logo": a dot-matrix portrait drawn on canvas.
 * Prints in like terminal output. Under the pointer, a lens reveals the photo's real
 * colours: the dots are the abstraction, the colour is the person.
 */
export default function Portrait({ start = true, delay = 0 }) {
  const ref = useRef(null);
  const played = useRef(false); // the print-in runs once per mount
  const reduced = useReducedMotion();

  useEffect(() => {
    const cv = ref.current;
    if (!cv || !start) return;
    const ctx = cv.getContext('2d');
    const fg = cssVar('--fg') || '#f3f3f1';
    const fgRgb = hexRgb(fg);
    const accent = cssVar('--accent') || '#0095b6';

    let step = 0;
    let raf = 0;
    let t0 = performance.now() + delay;
    let introDone = reduced || played.current;
    const mouse = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4, on: false };

    const size = () => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      step = r.width / PORTRAIT_COLS;
    };

    const draw = (now) => {
      const el = introDone ? Infinity : now - t0;
      // ease the lens toward the pointer
      mouse.x += (mouse.tx - mouse.x) * 0.22;
      mouse.y += (mouse.ty - mouse.y) * 0.22;
      const lens = step * 14;

      ctx.clearRect(0, 0, cv.width, cv.height);
      const half = step / 2;
      for (const d of DOTS) {
        const t = el - d.y * ROW_MS;
        if (t <= 0) continue;
        const k = t >= FADE_MS ? 1 : t / FADE_MS;
        const px = d.x * step + half;
        const py = d.y * step + half;
        const dx = px - mouse.x;
        const dy = py - mouse.y;
        const near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / lens);
        const r = half * (0.16 + 0.74 * d.l) * (0.4 + 0.6 * k) * (1 + near * 0.6);
        // the lens: real colour in the middle, fading back to plain dots at the rim
        const c = near > 0 ? Math.min(1, near * 2.2) : 0;
        ctx.globalAlpha = Math.min(1, (0.22 + 0.78 * d.l) * k + c * 0.6);
        if (k < 1 && k > 0.2) ctx.fillStyle = accent; // the row being printed
        else if (c > 0) {
          const [r1, g1, b1] = fgRgb;
          const [r2, g2, b2] = d.rgb;
          ctx.fillStyle = `rgb(${r1 + (r2 - r1) * c | 0},${g1 + (g2 - g1) * c | 0},${b1 + (b2 - b1) * c | 0})`;
        } else ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!introDone && now - t0 > INTRO_MS) introDone = played.current = true;
      const settling = Math.abs(mouse.tx - mouse.x) + Math.abs(mouse.ty - mouse.y) > 0.5;
      raf = !introDone || mouse.on || settling ? requestAnimationFrame(draw) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    let hideTimer = 0;
    const clearHideTimer = () => {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = 0;
      }
    };
    const setLens = (clientX, clientY) => {
      clearHideTimer();
      const r = cv.getBoundingClientRect();
      mouse.tx = clientX - r.left;
      mouse.ty = clientY - r.top;
      if (!mouse.on) {
        mouse.x = mouse.tx;
        mouse.y = mouse.ty;
      }
      mouse.on = true;
      kick();
    };
    const onMove = (e) => {
      if (reduced) return;
      if (e.pointerType === 'touch' && !mouse.on) return;
      setLens(e.clientX, e.clientY);
    };
    const onDown = (e) => {
      if (reduced) return;
      setLens(e.clientX, e.clientY);
    };
    const onLeave = (e) => {
      clearHideTimer();
      const fadeOut = () => {
        mouse.on = false;
        mouse.tx = mouse.ty = -1e4;
        mouse.x = mouse.y = -1e4;
        kick();
      };
      // On touch, linger briefly so a quick tap clearly reveals the photo's colour.
      if (e?.pointerType === 'touch') hideTimer = setTimeout(fadeOut, 1600);
      else fadeOut();
    };

    size();
    kick();
    const ro = new ResizeObserver(() => {
      size();
      kick();
    });
    ro.observe(cv);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onLeave);
    cv.addEventListener('pointercancel', onLeave);
    cv.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      clearHideTimer();
      ro.disconnect();
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerup', onLeave);
      cv.removeEventListener('pointercancel', onLeave);
      cv.removeEventListener('pointerleave', onLeave);
    };
  }, [reduced, start, delay]);

  return (
    <canvas
      ref={ref}
      className="portrait"
      style={{ aspectRatio: `${PORTRAIT_COLS} / ${ROWS}`, touchAction: 'pan-y' }}
      role="img"
      aria-label="Dot-matrix portrait of Radhesh Pai"
    />
  );
}
