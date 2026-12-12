export function touchHold(event, activate, isActive) {
  if (event.pointerType !== 'touch') return () => {};
  const timer = setTimeout(activate, 240);
  const preventScroll = (move) => { if (isActive()) move.preventDefault(); };
  window.addEventListener('touchmove', preventScroll, { passive: false, capture: true });
  return () => {
    clearTimeout(timer);
    window.removeEventListener('touchmove', preventScroll, true);
  };
}
