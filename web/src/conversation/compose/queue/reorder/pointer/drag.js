import { edgeScroll } from './list';
import { readDragSlots } from './slots/read';

export class QueueDrag {
  constructor(event, id, actions) {
    this.actions = actions;
    this.id = id;
    this.grip = event.currentTarget;
    this.list = this.grip.closest('.queue');
    this.pointer = event.pointerId;
    this.start = { x: event.clientX, y: event.clientY };
    this.startInList = this.localY(this.start.y);
    this.listeners = new AbortController();
    this.grip.setPointerCapture(this.pointer);
    for (const [type, fn] of Object.entries({
      pointermove: this.move,
      pointerup: this.end,
      pointercancel: this.cancel,
      lostpointercapture: this.cancel,
    }))
      this.grip.addEventListener(type, fn, { signal: this.listeners.signal });
  }

  move = (event) => {
    if (event.pointerId !== this.pointer) return;
    const direction = Math.sign(event.clientY - (this.point ?? this.start).y);
    if (direction) this.direction = direction;
    this.point = { x: event.clientX, y: event.clientY };
    if (!this.dragging) {
      if (Math.hypot(this.point.x - this.start.x, this.point.y - this.start.y) < 4) return;
      if (!this.actions.begin(this.id, this.grip)) return;
      this.dragging = true;
      this.slots = readDragSlots(this.list, this.id);
      this.list.addEventListener('scroll', this.updateTarget, {
        passive: true,
        signal: this.listeners.signal,
      });
    }
    this.updateTarget();
    if (!this.frame) this.frame = requestAnimationFrame(this.scroll);
  };

  localY(y) {
    return y - this.list.getBoundingClientRect().top + this.list.scrollTop;
  }

  updateTarget = () => {
    const delta = this.localY(this.point.y) - this.startInList;
    this.actions.select(this.slots.target(delta), delta);
  };

  scroll = (time) => {
    this.frame = 0;
    const speed = edgeScroll(this.list, this.point.x, this.point.y);
    // An edge only scrolls while the gesture leads toward it.
    if (Math.sign(speed) !== this.direction) {
      this.time = undefined;
      return;
    }
    const top = this.list.scrollTop;
    const elapsed = Math.min(32, time - (this.time ?? time - 16));
    this.time = time;
    this.list.scrollTop += speed * elapsed * 0.6;
    if (top !== this.list.scrollTop) {
      this.updateTarget();
      this.frame = requestAnimationFrame(this.scroll);
    }
  };

  end = (event) => {
    if (event.pointerId !== this.pointer) return;
    if (this.dragging) {
      const { left, right, top, bottom } = this.list.getBoundingClientRect();
      if (
        event.clientX >= left &&
        event.clientX <= right &&
        event.clientY >= top &&
        event.clientY <= bottom
      ) {
        this.actions.drop(this.slots.target(this.localY(event.clientY) - this.startInList));
      } else this.actions.abort();
    }
    this.dispose();
  };

  cancel = (event) => {
    if (event.pointerId !== this.pointer) return;
    if (this.dragging) this.actions.abort();
    this.dispose();
  };

  dispose() {
    this.listeners.abort();
    cancelAnimationFrame(this.frame);
    if (this.grip.hasPointerCapture(this.pointer)) this.grip.releasePointerCapture(this.pointer);
  }
}
