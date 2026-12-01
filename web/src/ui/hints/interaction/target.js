export function hintTarget(element) {
  const button = element?.closest?.('button, a[data-hint]');
  if (!button) return null;
  const row = button.matches('.thread,.resumeRow');
  const clipped = row && button.querySelector('.listTitle[data-overflow]');
  const text = clipped?.textContent || button.dataset.hint;
  return text ? { button, text, full: Boolean(clipped) } : null;
}
