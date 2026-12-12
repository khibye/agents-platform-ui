const duration = 190;

export function interpolatedHeight(from: number, to: number, elapsed: number, reduced: boolean) {
  const progress = reduced ? 1 : Math.max(0, Math.min(1, elapsed / duration));
  return {
    height: to + (from - to) * (1 - progress) ** 3,
    complete: progress === 1,
  };
}

/** Reflow the transcript with each animation frame while preserving its reading position. */
export function resizeEditor(editor: HTMLTextAreaElement, pane: HTMLElement, to: number) {
  const from = editor.getBoundingClientRect().height;
  let frame = 0;
  if (Math.abs(to - from) >= 0.5) {
    const start = performance.now();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = (now: number) => {
      const { height, complete } = interpolatedHeight(from, to, now - start, reduced);
      // A send glide already owns the transcript while the composer shrinks.
      // Its next frame will read the new geometry and keep the same velocity.
      const gap = pane.hasAttribute('data-send-gliding')
        ? null
        : pane.scrollHeight - pane.clientHeight - pane.scrollTop;
      editor.style.height = `${height}px`;
      if (gap !== null) pane.scrollTop = pane.scrollHeight - pane.clientHeight - gap;
      if (!complete) frame = requestAnimationFrame(step);
    };
    step(start);
  }
  return () => cancelAnimationFrame(frame);
}
