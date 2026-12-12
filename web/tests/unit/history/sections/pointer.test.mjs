import test from "node:test";
import assert from "node:assert/strict";
import { resizePointer } from "../../../../src/ui/controls/resize/pointer.js";

class Handle extends EventTarget {
  dataset = {};
  ownerDocument = { defaultView: new EventTarget() };
  captured = false;
  setPointerCapture() {
    this.captured = true;
  }
  hasPointerCapture() {
    return this.captured;
  }
  releasePointerCapture() {
    this.captured = false;
    this.emit("lostpointercapture");
  }
  emit(type, fields = {}) {
    this.dispatchEvent(
      Object.assign(new Event(type), { pointerId: 1, ...fields }),
    );
  }
}
for (const termination of [
  "pointerup",
  "pointercancel",
  "lostpointercapture",
]) {
  test(`resize previews samples and finalizes once on ${termination}`, () => {
    const target = new Handle(),
      samples = [];
    let commits = 0;
    const cleanup = resizePointer(
      {
        button: 0,
        isPrimary: true,
        pointerId: 1,
        clientY: 20,
        currentTarget: target,
        preventDefault() {},
      },
      (delta) => samples.push(delta),
      () => commits++,
    );
    target.emit("pointermove", { clientY: 30 });
    target.emit("pointermove", { clientY: 40 });
    assert.deepEqual(samples, [10, 20]);
    assert.equal(commits, 0);
    target.emit(termination);
    cleanup();
    target.emit("pointerup");
    assert.equal(commits, 1);
  });
}

for (const termination of ["blur", "Escape"]) {
  test(`resize finalizes once on window ${termination}`, () => {
    const target = new Handle();
    let commits = 0;
    const cleanup = resizePointer(
      {
        button: 0,
        isPrimary: true,
        pointerId: 1,
        clientY: 20,
        currentTarget: target,
        preventDefault() {},
      },
      () => {},
      () => commits++,
    );
    target.emit("pointermove", { clientY: 30 });
    const event = Object.assign(
      new Event(termination === "blur" ? "blur" : "keydown"),
      { key: termination },
    );
    target.ownerDocument.defaultView.dispatchEvent(event);
    cleanup();
    assert.equal(commits, 1);
  });
}
test("clicking or canceling an unchanged separator makes no persistent write", () => {
  const target = new Handle();
  let commits = 0;
  const cleanup = resizePointer(
    {
      button: 0,
      isPrimary: true,
      pointerId: 1,
      clientY: 20,
      currentTarget: target,
      preventDefault() {},
    },
    () => {},
    () => commits++,
  );
  cleanup();
  target.emit("pointerup");
  assert.equal(commits, 0);
});
