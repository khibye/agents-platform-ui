const transcriptSelector = ".transcript";
const messageSelector = "[data-turn-anchor]";

function extraInlineRoom(text, available, actionWidth) {
  const range = document.createRange();
  range.selectNodeContents(text);
  const longest = Math.max(
    0,
    ...Array.from(range.getClientRects(), (line) => line.width),
  );
  return Math.max(
    0,
    Math.min(actionWidth, Math.ceil(longest - available + actionWidth)),
  );
}

export function measureEditPosition(message, button) {
  const pane = message.closest(transcriptSelector);
  const first = pane.firstElementChild;
  const viewport = pane.getBoundingClientRect();
  const { top, height, bottom, width } = message.getBoundingClientRect();
  const trigger = button.getBoundingClientRect();
  const text = message.querySelector(".userMessageText");
  const textBounds = text.getBoundingClientRect();
  const short = first && pane.scrollHeight <= pane.clientHeight + 1;
  const inset = short
    ? first.getBoundingClientRect().top -
      viewport.top -
      (parseFloat(getComputedStyle(first).marginBlockStart) || 0)
    : null;
  const style = getComputedStyle(message);
  const size = parseFloat(style.getPropertyValue("--message-edit-size"));
  const gap = parseFloat(style.getPropertyValue("--edit-actions-gap"));
  const lineHeight = parseFloat(style.lineHeight);
  const room = upwardRoom(top - viewport.top, Math.min(16, lineHeight));
  return {
    height,
    originalWidth: width,
    width:
      width +
      (style.direction === "ltr"
        ? extraInlineRoom(text, textBounds.width, size + gap)
        : 0),
    textHeight: textBounds.height,
    inset,
    scroll: pane.scrollTop,
    room,
    buttonOffset: room ? bottom - trigger.bottom : trigger.top - top,
    direction: style.direction,
  };
}

// Keep the lower edge fixed when the first extra line fits above the prompt.
// Longer drafts can grow below once they reach the transcript's reading inset.
export function upwardRoom(offset, controls) {
  const available = Math.max(0, offset - 20);
  return available >= controls ? available : 0;
}

export function observeEditPosition(field, position) {
  const pane = field.closest(transcriptSelector);
  const message = field.closest(messageSelector);
  if (!pane || !message || !position) return;
  let last = pane.scrollTop;
  let released = false;
  function release() {
    released = true;
  }
  function align() {
    const limit = pane.scrollHeight - pane.clientHeight;
    // The browser may scroll the textarea's caret into view while the draft is
    // changing. Real scroll gestures take precedence over that correction.
    if (
      !message.contains(message.ownerDocument?.activeElement ?? null) &&
      Math.abs(Math.min(last, limit) - pane.scrollTop) > 1
    )
      released = true;
    if (released) return;
    const growth = message.getBoundingClientRect().height - position.height;
    const shift = Math.min(position.room, Math.max(0, growth));
    // Short, bottom-aligned threads have usable space above but no scroll range.
    const insetShift = Math.min(shift, position.inset ?? 0);
    if (position.inset != null)
      pane.style.setProperty("--edit-upward-shift", `${insetShift}px`);
    pane.scrollTop = position.scroll + shift - insetShift;
    last = pane.scrollTop;
  }
  align();
  const observer = new ResizeObserver(align);
  observer.observe(message);
  pane.addEventListener("wheel", release);
  pane.addEventListener("touchmove", release);
  return () => {
    observer.disconnect();
    pane.removeEventListener("wheel", release);
    pane.removeEventListener("touchmove", release);
    if (position.inset != null)
      pane.style.removeProperty("--edit-upward-shift");
    if (!released && Math.abs(last - pane.scrollTop) <= 1)
      pane.scrollTop = position.scroll;
  };
}
