// Start at the minimum visible size. Only the space beyond it can trail the input.
export function resizeBox(
  node,
  property,
  current,
  minimum,
  target,
  duration,
  previous,
) {
  if (previous?.target === target && previous.minimum === minimum)
    return previous;
  previous?.animation?.cancel();
  const start = Math.max(current, minimum);
  const animation =
    duration && Math.abs(target - start) > 0.5
      ? node.animate(
          [{ [property]: `${start}px` }, { [property]: `${target}px` }],
          { duration, easing: "ease-out" },
        )
      : null;
  return { animation, target, minimum };
}
