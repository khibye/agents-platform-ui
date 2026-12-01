function fade(distance) {
  return Math.min(64, Math.max(0, distance)) + 'px';
}

export function updateEdges(element, editing) {
  const max = element.scrollWidth - element.clientWidth;
  const rtl = getComputedStyle(element).direction === 'rtl';
  const left = rtl ? max + element.scrollLeft : element.scrollLeft;
  element.style.setProperty('--title-left', fade(left));
  element.style.setProperty('--title-right', fade(max - left));
  if (element.tagName !== 'H1' || editing) return;
  if (max > 1) element.tabIndex = 0;
  else element.removeAttribute('tabindex');
}

export function scrollHeading(event) {
  if (event.shiftKey || event.ctrlKey || event.deltaX || !event.deltaY) return;
  const element = event.currentTarget;
  const old = element.scrollLeft;
  const unit = [1, 16, element.clientWidth][event.deltaMode] ?? 1;
  const sign = getComputedStyle(element).direction === 'rtl' ? -1 : 1;
  element.scrollLeft += sign * unit * event.deltaY;
  if (element.scrollLeft !== old) event.preventDefault();
}
