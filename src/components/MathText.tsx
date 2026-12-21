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

export const MathText = memo(function MathText({
  text,
  as = 'span',
  className,
}: MathTextProps) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.textContent = text || '';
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
      }
    } catch {
      // Fallback safely to raw text if KaTeX encounters unexpected input
    }
  }, [text]);

  if (as === 'div') {
    return (
      <div
        ref={(node) => {
          ref.current = node;
        }}
        className={className}
      />
    );
  }

  return (
    <span
      ref={(node) => {
        ref.current = node;
      }}
      className={className}
    />
  );
});
