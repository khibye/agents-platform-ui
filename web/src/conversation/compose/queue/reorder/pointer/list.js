export function revealRow(list, id) {
  const row = Array.from(list.children).find((entry) => entry.dataset.queueId === id);
  if (!row) return;
  const offset = row.offsetTop;
  if (offset < list.scrollTop) list.scrollTop = offset;
  else if (offset + row.offsetHeight > list.scrollTop + list.clientHeight)
    list.scrollTop = offset + row.offsetHeight - list.clientHeight;
}

export function edgeScroll(list, x, y) {
  const box = list.getBoundingClientRect();
  if (x < box.left || x > box.right) return 0;
  const band = Math.min(36, box.height / 4);
  const nearTop = y - box.top;
  const nearBottom = box.bottom - y;
  if (nearTop < band) return -Math.min(1, 1 - nearTop / band);
  if (nearBottom < band) return Math.min(1, 1 - nearBottom / band);
  return 0;
}
