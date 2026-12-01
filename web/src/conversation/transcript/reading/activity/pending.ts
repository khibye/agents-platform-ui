/** Leave the activity control readable below the transcript's 18px fade. */
const visibleInset = 20;

export function pendingRevealLimit(pane: HTMLElement, button: Element) {
  const response = button.closest('[data-awaiting-answer]');
  if (!response) return undefined;

  return () => {
    if (!response.isConnected || !response.hasAttribute('data-awaiting-answer')) return undefined;
    const offset = button.getBoundingClientRect().top - pane.getBoundingClientRect().top;
    return pane.scrollTop + offset - visibleInset;
  };
}
