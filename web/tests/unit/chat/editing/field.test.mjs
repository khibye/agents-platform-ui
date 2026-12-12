import assert from "node:assert/strict";
import test from "node:test";
import { resizeBox } from "../../../../src/conversation/transcript/messages/editing/field/sizing/resize.js";
import { draftWidth } from "../../../../src/conversation/transcript/messages/editing/field/sizing/width.js";
import { editorHeight } from "../../../../src/chat/composer/sizing/measure.ts";

import {
  observeEditPosition,
  upwardRoom,
} from "../../../../src/conversation/transcript/messages/editing/field/anchor.js";

test("inline sizing preserves subpixel wrapping, blank lines and the active selection", (t) => {
  const original = globalThis.getComputedStyle;
  globalThis.getComputedStyle = () => ({
    borderTopWidth: "0px",
    borderBottomWidth: "0px",
    minHeight: "23.1px",
    maxHeight: "277.2px",
  });
  t.after(() => {
    globalThis.getComputedStyle = original;
  });
  let attached = false;
  const probe = {
    style: {},
    classList: { add() {} },
    removeAttribute() {},
    setAttribute() {},
    remove() {
      attached = false;
    },
    get scrollHeight() {
      assert.equal(attached, true);
      assert.equal(this.style.width, "151.625px");
      assert.equal(this.style.height, "0px");
      return Math.round(this.value.split("\n").length * 23.1);
    },
  };
  const input = {
    offsetWidth: 152,
    value: "First\nSecond\n\n",
    selectionStart: 3,
    scrollTop: 0,
    cloneNode: () => probe,
    after(node) {
      assert.equal(node, probe);
      attached = true;
    },
  };
  assert.equal(editorHeight(input, 151.625), 92);
  assert.equal(probe.value, input.value);
  assert.equal(attached, false);
  assert.equal(input.selectionStart, 3);
  input.value = "Another line\n".repeat(30);
  input.scrollTop = 153;
  assert.equal(editorHeight(input, 151.625), 277.2);
  assert.equal(input.scrollTop, 153);
  assert.equal(attached, false);
});

test("the editor only lifts the message when there is room for the controls and reading inset", () => {
  assert.equal(upwardRoom(20, 34), 0);
  assert.equal(upwardRoom(53, 34), 0);
  assert.equal(upwardRoom(54, 34), 34);
  assert.equal(upwardRoom(56, 54), 0);
  assert.equal(upwardRoom(180, 54), 160);
});

test("editor growth keeps the bottom stable, reverses on cancel and yields to the reader", (t) => {
  const original = {
    style: globalThis.getComputedStyle,
    observer: globalThis.ResizeObserver,
  };
  t.after(() => {
    globalThis.getComputedStyle = original.style;
    globalThis.ResizeObserver = original.observer;
  });
  let resize;
  globalThis.getComputedStyle = () => ({
    getPropertyValue: (name) =>
      name === "--message-edit-size" ? "24px" : "10px",
  });
  globalThis.ResizeObserver = class {
    constructor(callback) {
      resize = callback;
    }
    observe() {}
    disconnect() {
      resize = null;
    }
  };
  const pane = {
    addEventListener() {},
    removeEventListener() {},
    scrollTop: 400,
    clientHeight: 500,
    scrollHeight: 2000,
    getBoundingClientRect: () => ({ top: 200 }),
  };
  let height = 40;
  const row = {
    contains: () => false,
    getBoundingClientRect: () => ({ height }),
  };
  const field = {
    closest: (selector) => (selector === ".transcript" ? pane : row),
  };
  const position = { scroll: 400, room: 95, height };
  const cancel = observeEditPosition(field, position);
  for (height of [42, 56, 68, 74, 116, 160, 110]) {
    resize();
    assert.equal(pane.scrollTop, 400 + Math.min(95, height - 40));
  }
  cancel();
  assert.equal(pane.scrollTop, 400);
  assert.equal(resize, null);
  const close = observeEditPosition(field, position);
  pane.scrollTop = 256;
  height = 165;
  resize();
  close();
  assert.equal(pane.scrollTop, 256);
});

test("a short thread spends its blank upper inset before scrolling", (t) => {
  const original = globalThis.ResizeObserver;
  let resize;
  t.after(() => {
    globalThis.ResizeObserver = original;
  });
  globalThis.ResizeObserver = class {
    constructor(callback) {
      resize = callback;
    }
    observe() {}
    disconnect() {}
  };

  const props = new Map();
  const pane = {
    addEventListener() {},
    removeEventListener() {},
    scrollTop: 0,
    clientHeight: 500,
    scrollHeight: 500,
    style: {
      setProperty: (name, value) => props.set(name, value),
      removeProperty: (name) => props.delete(name),
    },
  };
  let height = 40;
  const row = {
    contains: () => false,
    getBoundingClientRect: () => ({ height }),
  };
  const field = {
    closest: (selector) => (selector === ".transcript" ? pane : row),
  };
  const cancel = observeEditPosition(field, {
    scroll: 0,
    inset: 160,
    room: 180,
    height,
  });
  for (height of [56, 90, 55, 40]) {
    resize();
    assert.equal(props.get("--edit-upward-shift"), `${height - 40}px`);
    assert.equal(pane.scrollTop, 0);
  }
  cancel();
  assert.equal(props.has("--edit-upward-shift"), false);
});

test("an edited line grows to the reading limit and resets to its original width", (t) => {
  const original = globalThis.getComputedStyle;
  t.after(() => {
    globalThis.getComputedStyle = original;
  });
  const row = {};
  const pane = { clientWidth: 800 };
  globalThis.getComputedStyle = (node) =>
    node === row
      ? {
          getPropertyValue: (name) =>
            name === "--message-max-width" ? "90%" : "540px",
        }
      : { paddingLeft: "30px", paddingRight: "30px" };
  const edit = {
    original: { user: "Hi" },
    position: { originalWidth: 168, width: 178 },
    text: "Longer",
  };
  assert.deepEqual(draftWidth(pane, row, 270, 88, edit), {
    required: 360,
    target: 376,
  });
  assert.deepEqual(draftWidth(pane, row, 850, 88, edit), {
    required: 540,
    target: 540,
  });
  assert.deepEqual(draftWidth(pane, row, 850, 88, { ...edit, closing: true }), {
    required: 168,
    target: 168,
  });
  pane.clientWidth = 400;
  assert.deepEqual(draftWidth(pane, row, 850, 88, edit), {
    required: 306,
    target: 306,
  });
});

test("the visible text bounds lead the resize on the first keyframe", () => {
  const calls = [];
  const node = {
    animate(frames, options) {
      calls.push({ frames, options });
      return { cancel() {} };
    },
  };
  resizeBox(node, "inlineSize", 180, 230, 246, 160);
  resizeBox(node, "blockSize", 23, 46, 50, 160);
  assert.deepEqual(
    calls.map(({ frames }) => frames),
    [
      [{ inlineSize: "230px" }, { inlineSize: "246px" }],
      [{ blockSize: "46px" }, { blockSize: "50px" }],
    ],
  );
});
