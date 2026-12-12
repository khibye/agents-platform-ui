import { useLayoutEffect, useRef } from "react";

export function useEditorExit(closing, finish) {
  const form = useRef(null);
  const complete = useRef(finish);
  useLayoutEffect(() => {
    complete.current = finish;
  });
  useLayoutEffect(() => {
    if (!closing) return;
    const targets = form.current.querySelectorAll(
      ".messageEditorField, .messageEditActions, .messageEditDetails",
    );
    const motions = [form.current.parentElement, ...targets].flatMap((node) =>
      node.getAnimations(),
    );
    if (!motions.length) {
      complete.current();
      return;
    }
    let current = true;
    Promise.allSettled(motions.map((motion) => motion.finished)).then(() => {
      if (current) complete.current();
    });
    return () => {
      current = false;
    };
  }, [closing]);
  return form;
}
