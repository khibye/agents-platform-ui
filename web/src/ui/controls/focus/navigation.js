/** Track actual Tab entry rather than text inputs' autofocus-inclusive :focus-visible. */
export function observeNavigationFocus(element, change, accepts = target => target.matches('textarea')) {
  const document = element.ownerDocument;
  const options = { capture: true };
  let navigating = false;
  function keydown(event) {
    navigating = event.key === 'Tab' && !event.isComposing && event.keyCode !== 229;
    if (!navigating) change(false);
  }
  function keyup() { navigating = false; }
  function pointer() { navigating = false; change(false); }
  function focus(event) { change(navigating && accepts(event.target)); }
  function blur() { change(false); }
  document.addEventListener('keydown', keydown, options);
  document.addEventListener('keyup', keyup, options);
  document.addEventListener('pointerdown', pointer, options);
  element.addEventListener('focusin', focus);
  element.addEventListener('focusout', blur);
  return () => {
    document.removeEventListener('keydown', keydown, options);
    document.removeEventListener('keyup', keyup, options);
    document.removeEventListener('pointerdown', pointer, options);
    element.removeEventListener('focusin', focus);
    element.removeEventListener('focusout', blur);
  };
}
