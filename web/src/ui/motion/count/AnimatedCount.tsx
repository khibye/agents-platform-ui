import { useLayoutEffect, useRef } from 'react';
import { useLocale } from '../../../i18n';
import { countAt } from './steps';
import './count.css';

export function AnimatedCount({ value }: { value: number }) {
  const { formatNumber } = useLocale();
  const visual = useRef<HTMLSpanElement>(null);
  const painted = useRef(value);

  useLayoutEffect(() => {
    const node = visual.current;
    if (!node) return;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const start = painted.current;
    const began = performance.now();
    let frame = 0;

    function paint(number: number) {
      painted.current = number;
      node!.dataset.count = formatNumber(number);
    }
    function tick(now: number) {
      paint(preference.matches ? value : countAt(start, value, now - began));
      if (painted.current !== value) frame = requestAnimationFrame(tick);
    }
    function finish() {
      if (preference.matches) {
        cancelAnimationFrame(frame);
        paint(value);
      }
    }
    tick(began);
    preference.addEventListener('change', finish);
    return () => {
      cancelAnimationFrame(frame);
      preference.removeEventListener('change', finish);
    };
  }, [value, formatNumber]);

  return (
    <span className="animatedCount">
      <span className="countExact">{formatNumber(value)}</span>
      <span ref={visual} aria-hidden="true" className="countPaint" />
    </span>
  );
}
