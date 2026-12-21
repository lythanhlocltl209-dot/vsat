import { useEffect, type RefObject } from 'react';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Throttled pointer spotlight hook (UI-Max PERF-01 / INTERACTION-01):
 * updates CSS custom properties `--mx` / `--my` inside requestAnimationFrame
 * with zero React re-renders and automatic listener cleanup.
 */
export function usePointerSpotlight<T extends HTMLElement>(ref: RefObject<T | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof window === 'undefined' || !window.matchMedia('(hover: hover)').matches) return;
    if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return;

    let rafId = 0;
    let lastX = 0;
    let lastY = 0;

    const apply = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      const x = ((lastX - rect.left) / Math.max(1, rect.width)) * 100;
      const y = ((lastY - rect.top) / Math.max(1, rect.height)) * 100;
      el.style.setProperty('--mx', `${x.toFixed(1)}%`);
      el.style.setProperty('--my', `${y.toFixed(1)}%`);
    };

    const onPointerMove = (e: PointerEvent) => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(apply);
      }
    };

    const onPointerLeave = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      el.style.removeProperty('--mx');
      el.style.removeProperty('--my');
    };

    el.addEventListener('pointermove', onPointerMove, { passive: true });
    el.addEventListener('pointerleave', onPointerLeave, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [ref]);
}

/**
 * Progressive-enhancement scroll reveal fallback per Modern Web Guidance:
 * Native CSS `animation-timeline: view()` handles capable browsers;
 * this observer runs only when native scroll-driven timelines aren't supported
 * and the user has no reduced-motion preference.
 */
export function useScrollRevealFallback(depKey: string) {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const supportsViewTimeline =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
    if (supportsViewTimeline) return;
    if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;

    const nodes = document.querySelectorAll<HTMLElement>('[data-reveal]');
    if (!nodes.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [depKey]);
}

/**
 * Tracks whether the page has scrolled past a subtle threshold so the sticky
 * header gains layered elevation without layout shifts.
 */
export function useHeaderScrollState() {
  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      document.documentElement.toggleAttribute('data-scrolled', window.scrollY > 14);
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);
}
