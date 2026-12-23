import { memo, useEffect, useRef } from 'react';
import renderMathInElement from 'katex/contrib/auto-render';

interface MathTextProps {
  text: string;
  as?: 'span' | 'div';
  className?: string;
}

const KATEX_OPTIONS = {
  delimiters: [
    { left: '$$', right: '$$', display: true },
    { left: '$', right: '$', display: false },
  ],
  throwOnError: false,
} as const;

// Simple bounded cache so repeated renders of the same math string skip re-parsing KaTeX
const RENDER_CACHE = new Map<string, string>();
const MAX_CACHE_ENTRIES = 1500;

function getCachedHtml(text: string): string | undefined {
  const hit = RENDER_CACHE.get(text);
  if (hit !== undefined) {
    // Refresh LRU order
    RENDER_CACHE.delete(text);
    RENDER_CACHE.set(text, hit);
  }
  return hit;
}

function setCachedHtml(text: string, html: string): void {
  if (RENDER_CACHE.size >= MAX_CACHE_ENTRIES) {
    const oldest = RENDER_CACHE.keys().next().value;
    if (oldest !== undefined) RENDER_CACHE.delete(oldest);
  }
  RENDER_CACHE.set(text, html);
}

export const MathText = memo(function MathText({
  text,
  as = 'span',
  className,
}: MathTextProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const raw = text || '';
    const cached = getCachedHtml(raw);
    if (cached !== undefined) {
      el.innerHTML = cached;
      return;
    }

    el.textContent = raw;
    if (!raw.includes('$')) {
      setCachedHtml(raw, el.innerHTML);
      return;
    }

    try {
      const fn =
        typeof renderMathInElement === 'function'
          ? renderMathInElement
          : (renderMathInElement as unknown as { default?: typeof renderMathInElement })?.default;
      if (typeof fn === 'function') {
        fn(el, {
          delimiters: [...KATEX_OPTIONS.delimiters],
          throwOnError: KATEX_OPTIONS.throwOnError,
        });
        setCachedHtml(raw, el.innerHTML);
      }
    } catch {
      // Fallback safely to raw text if KaTeX encounters unexpected input
    }
  }, [text]);

  const mergedCls = className ? `math-text ${className}` : 'math-text';

  if (as === 'div') {
    return (
      <div
        ref={(node) => {
          ref.current = node;
        }}
        className={mergedCls}
      />
    );
  }

  return (
    <span
      ref={(node) => {
        ref.current = node;
      }}
      className={mergedCls}
    />
  );
});
