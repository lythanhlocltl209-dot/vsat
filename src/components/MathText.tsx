import { memo, useEffect, useRef } from 'react';
import renderMathInElement from 'katex/contrib/auto-render';

interface MathTextProps {
  text: string;
  as?: 'span' | 'div';
  className?: string;
}

const DELIMITERS = [
  { left: '$$', right: '$$', display: true },
  { left: '$', right: '$', display: false },
];

export const MathText = memo(function MathText({ text, as = 'span', className }: MathTextProps) {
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
      fn?.(el, { delimiters: DELIMITERS, throwOnError: false });
    } catch {
      // Keep plain text fallback
    }
  }, [text]);

  const Tag = as;
  return <Tag ref={(n) => { ref.current = n; }} className={className} />;
});
