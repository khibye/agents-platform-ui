type Dimensions = Pick<HTMLElement, 'scrollTop' | 'scrollHeight' | 'clientHeight'>;

export function scrollMetrics({ scrollHeight, clientHeight, scrollTop }: Dimensions) {
  const limit = Math.max(0, scrollHeight - clientHeight);
  const offset = Math.min(limit, Math.max(0, scrollTop));
  return {
    fraction: Math.min(1, clientHeight / (scrollHeight || 1)),
    position: limit ? offset / limit : 0,
    remaining: limit - offset,
  };
}

export function scrollBehavior(): ScrollBehavior {
  return matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
}
