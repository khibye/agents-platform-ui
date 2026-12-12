/** Measure the wrapped text independently of the animated editor. */
export function editorHeight(writer: HTMLTextAreaElement, width = writer.offsetWidth): number {
  const measure = writer.cloneNode(false) as HTMLTextAreaElement;
  measure.removeAttribute('id');
  measure.removeAttribute('name');
  measure.setAttribute('aria-hidden', 'true');
  measure.tabIndex = -1;
  measure.value = writer.value;
  measure.classList.add('composerMeasure');
  measure.style.width = `${width}px`;
  measure.style.height = '0px';
  writer.after(measure);
  try {
    const style = getComputedStyle(writer);
    // scrollHeight is already the wrapped content plus padding. Reading a second
    // bounding box can return a transition's starting height under reduced motion.
    const border = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
    const min = parseFloat(style.minHeight) || 0;
    const max = style.maxHeight === 'none' ? Infinity : parseFloat(style.maxHeight);
    return Math.max(min, Math.min(measure.scrollHeight + border, max));
  } finally {
    measure.remove();
  }
}
