import { useLayoutEffect, useRef } from "react";
import { editorHeight } from "../../../../../../chat/composer/sizing/measure";
import { draftWidth } from "./width";
import { resizeBox } from "./resize";

function fit(element, pane, row, editor, hasError, motion) {
  const frame = element.parentElement;
  const rowWidth = row.getBoundingClientRect().width;
  const fieldBounds = frame.getBoundingClientRect();
  const chrome = rowWidth - fieldBounds.width;
  const width = draftWidth(
    pane,
    row,
    frame.firstElementChild.getBoundingClientRect().width,
    chrome,
    editor,
    hasError,
  );
  const fieldWidth = Math.max(1, width.target - chrome);
  const height = editorHeight(element, fieldWidth);
  const minimumHeight = editor.closing ? 0 : height;
  const targetHeight = editor.closing
    ? editor.position.textHeight
    : height + (height > editor.position.textHeight + 1 ? 4 : 0);
  const duration = matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 0
    : parseFloat(getComputedStyle(row).getPropertyValue("--motion-fast")) *
      1000;

  row.style.setProperty("--edit-draft-width", `${width.target}px`);
  frame.style.setProperty("--message-field-width", `${fieldWidth}px`);
  frame.style.setProperty("--message-field-height", `${height}px`);
  frame.style.setProperty("--message-frame-height", `${targetHeight}px`);
  motion.width = resizeBox(
    row,
    "inlineSize",
    rowWidth,
    editor.closing ? 0 : width.required,
    width.target,
    duration,
    motion.width,
  );
  motion.height = resizeBox(
    frame,
    "blockSize",
    fieldBounds.height,
    minimumHeight,
    targetHeight,
    duration,
    motion.height,
  );
}

export function useFieldHeight(field, editor, hasError) {
  const measure = useRef(null);
  const draft = useRef({ editor, hasError });
  useLayoutEffect(() => {
    const element = field.current;
    const row = element.closest(".userMessage");
    const pane = row.parentElement;
    const motion = {};
    measure.current = ({ editor, hasError }) => fit(element, pane, row, editor, hasError, motion);
    return () => {
      motion.width?.animation?.cancel();
      motion.height?.animation?.cancel();
      row.style.removeProperty("--edit-draft-width");
    };
  }, [field]);
  useLayoutEffect(() => {
    draft.current = { editor, hasError };
    measure.current(draft.current);
  }, [editor, hasError]);
  useLayoutEffect(() => {
    const element = field.current;
    const pane = element.closest(".userMessage").parentElement;
    let width = pane.clientWidth;
    const resize = () => {
      if (pane.clientWidth === width) return;
      width = pane.clientWidth;
      measure.current(draft.current);
    };
    const fonts = () => measure.current(draft.current);
    const observer = new ResizeObserver(resize);
    observer.observe(pane);
    document.fonts.addEventListener("loadingdone", fonts);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fonts);
    };
  }, [field]);
}
