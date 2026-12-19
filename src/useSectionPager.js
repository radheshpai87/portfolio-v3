import { useEffect } from 'react';

const DESKTOP = '(min-width: 861px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)';
const QUIET_MS = 180; // a trackpad's momentum must pause this long before the next step
const EDGE = 4;

// Can something under the pointer still scroll that way (project list, git log)? Then leave it alone.
function innerCanScroll(el, dir) {
  for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1) continue;
    if (!/(auto|scroll)/.test(getComputedStyle(el).overflowY)) continue;
    if (dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
  }
  return false;
}

/** One wheel or trackpad scroll moves one section, smoothly. Tall sections scroll normally inside. */
export function useSectionPager() {
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP);
    let lockedUntil = 0;

    const onWheel = (e) => {
      if (!mq.matches || e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const now = performance.now();
      // still gliding, or the tail of the same swipe
      if (now < lockedUntil) {
        e.preventDefault();
        lockedUntil = Math.max(lockedUntil, now + QUIET_MS);
        return;
      }
      const dir = Math.sign(e.deltaY);
      if (innerCanScroll(e.target, dir)) return;

      const vh = window.innerHeight;
      const max = document.documentElement.scrollHeight - vh;
      const y = window.scrollY;
      const sections = [...document.querySelectorAll('.out')].map((el) => {
        const top = el.getBoundingClientRect().top + y;
        return { top: Math.round(top), bottom: Math.round(top + el.offsetHeight) };
      });
      // the section being read, if it is meaningfully taller than the screen (more than its padding)
      const tall = sections.find((s) => s.bottom - s.top > vh + 60 && y >= s.top - EDGE && y < s.bottom - EDGE);
      if (tall && (dir > 0 ? y + vh < tall.bottom - EDGE : y > tall.top + EDGE)) return;

      const stops = [0, ...sections.map((s) => Math.min(s.top, max)), max];
      const next = dir > 0 ? stops.find((t) => t > y + EDGE) : stops.findLast((t) => t < y - EDGE);
      if (next === undefined) return;
      e.preventDefault();
      lockedUntil = now + 650;
      window.scrollTo({ top: next, behavior: 'smooth' });
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, []);
}
