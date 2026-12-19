import { useEffect } from 'react';

const REDUCED = '(prefers-reduced-motion: reduce)';
const DESKTOP = '(min-width: 861px) and (min-height: 600px)';
const QUIET_MS = 180; // a trackpad's momentum must pause this long before the next step
const EDGE = 4;
const SWIPE_MIN_PX = 48;

// Can something under the pointer still scroll that way (project list, git log)? Then leave it alone.
function innerCanScroll(el, dir) {
  for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1) continue;
    if (!/(auto|scroll)/.test(getComputedStyle(el).overflowY)) continue;
    if (dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
  }
  return false;
}

function stepSection(dir) {
  const vh = window.innerHeight;
  const max = document.documentElement.scrollHeight - vh;
  const y = window.scrollY;
  const sections = [...document.querySelectorAll('.out')].map((el) => {
    const top = el.getBoundingClientRect().top + y;
    return { top: Math.round(top), bottom: Math.round(top + el.offsetHeight) };
  });
  // the section being read, if it is meaningfully taller than the screen (more than its padding)
  const tall = sections.find((s) => s.bottom - s.top > vh + 60 && y >= s.top - EDGE && y < s.bottom - EDGE);
  if (tall && (dir > 0 ? y + vh < tall.bottom - EDGE : y > tall.top + EDGE)) return false;

  const stops = [0, ...sections.map((s) => Math.min(s.top, max)), max];
  const next = dir > 0 ? stops.find((t) => t > y + EDGE) : stops.findLast((t) => t < y - EDGE);
  if (next === undefined) return false;
  window.scrollTo({ top: next, behavior: 'smooth' });
  return true;
}

/** One wheel, trackpad scroll, or mobile swipe moves one section, smoothly. Tall sections scroll normally inside. */
export function useSectionPager() {
  useEffect(() => {
    const desktopMq = window.matchMedia(DESKTOP);
    const reducedMq = window.matchMedia(REDUCED);
    let lockedUntil = 0;

    const onWheel = (e) => {
      if (!desktopMq.matches || reducedMq.matches || e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const now = performance.now();
      // still gliding, or the tail of the same swipe
      if (now < lockedUntil) {
        e.preventDefault();
        lockedUntil = Math.max(lockedUntil, now + QUIET_MS);
        return;
      }
      const dir = Math.sign(e.deltaY);
      if (innerCanScroll(e.target, dir)) return;
      if (stepSection(dir)) {
        e.preventDefault();
        lockedUntil = now + 650;
      }
    };

    // Mobile / touch swipe section snapping
    let touch = null;
    const onTouchStart = (e) => {
      if (reducedMq.matches || e.touches.length !== 1) return;
      const t = e.touches[0];
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.closest?.('.portrait, .fx-list ul')) {
        touch = null;
        return;
      }
      touch = { x: t.clientX, y: t.clientY, scrollY: window.scrollY, target: e.target, t: performance.now() };
    };
    const onTouchEnd = (e) => {
      if (!touch || reducedMq.matches || !e.changedTouches.length) return;
      const now = performance.now();
      const t = e.changedTouches[0];
      const dx = t.clientX - touch.x;
      const dy = touch.y - t.clientY; // positive = finger moved up = scroll down
      const dt = now - touch.t;
      const startTarget = touch.target;
      touch = null;

      if (dt > 700 || Math.abs(dy) < SWIPE_MIN_PX || Math.abs(dx) > Math.abs(dy) || now < lockedUntil) return;
      const dir = Math.sign(dy);
      if (innerCanScroll(startTarget, dir)) return;
      if (stepSection(dir)) lockedUntil = now + 600;
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, []);
}
