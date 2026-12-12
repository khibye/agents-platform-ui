export function resizePointer(event, update, commit, axis = "clientY") {
  if (event.button !== 0 || !event.isPrimary) return () => {};
  event.preventDefault();
  const target = event.currentTarget,
    id = event.pointerId,
    origin = event[axis];
  const surface = target.ownerDocument?.defaultView;
  let changed = false;
  target.setPointerCapture(id);
  target.dataset.resizing = "true";
  function move(next) {
    if (next.pointerId === id) {
      changed = next[axis] !== origin;
      update(next[axis] - origin);
    }
  }
  function key(next) {
    if (next.key === "Escape") {
      next.preventDefault();
      end();
    }
  }
  let finished = false;
  function end(next) {
    if (finished || (next?.pointerId !== undefined && next.pointerId !== id))
      return;
    finished = true;
    target.removeEventListener("pointermove", move);
    target.removeEventListener("pointerup", end);
    target.removeEventListener("pointercancel", end);
    target.removeEventListener("lostpointercapture", end);
    surface?.removeEventListener("blur", end);
    surface?.removeEventListener("keydown", key);
    delete target.dataset.resizing;
    if (target.hasPointerCapture(id)) target.releasePointerCapture(id);
    if (changed) commit();
  }
  target.addEventListener("pointermove", move);
  target.addEventListener("pointerup", end);
  target.addEventListener("pointercancel", end);
  target.addEventListener("lostpointercapture", end);
  surface?.addEventListener("blur", end);
  surface?.addEventListener("keydown", key);
  return end;
}
