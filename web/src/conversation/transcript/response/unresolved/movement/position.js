const gutter = 8;

function bounds(panel) {
  const viewport = window.visualViewport;
  const left = (viewport?.offsetLeft ?? 0) + gutter;
  const top = (viewport?.offsetTop ?? 0) + gutter;
  const width = viewport?.width ?? document.documentElement.clientWidth;
  const height = viewport?.height ?? document.documentElement.clientHeight;
  return {
    left,
    top,
    right: left + Math.max(0, width - panel.offsetWidth - 2 * gutter),
    bottom: top + Math.max(0, height - panel.offsetHeight - 2 * gutter),
  };
}

export function place(panel, x, y) {
  const { left, top, right, bottom } = bounds(panel);
  panel.style.setProperty('--reader-x', Math.min(right, Math.max(left, x)) + 'px');
  panel.style.setProperty('--reader-y', Math.min(bottom, Math.max(top, y)) + 'px');
  panel.setAttribute('data-positioned', '');
}

export function switchSide(panel) {
  const { left, top, right, bottom } = bounds(panel);
  const rect = panel.getBoundingClientRect();
  if (right - left > bottom - top) {
    place(panel, rect.left < (left + right) / 2 ? right : left, rect.top);
  } else {
    place(panel, rect.left, rect.top < (top + bottom) / 2 ? bottom : top);
  }
}

export function reset(panel) {
  panel.removeAttribute('data-positioned');
  panel.style.removeProperty('--reader-x');
  panel.style.removeProperty('--reader-y');
}

const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function moveWithKeys(panel, event) {
  if (event.key === 'Home') reset(panel);
  else {
    const direction = directions[event.key];
    if (!direction) return;
    const rect = panel.getBoundingClientRect();
    const step = event.shiftKey ? 48 : 16;
    place(panel, rect.left + direction[0] * step, rect.top + direction[1] * step);
  }
  event.preventDefault();
}
