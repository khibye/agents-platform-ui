export function scheduleArrival(find, started) {
  let frame;
  let attempts = 0;
  function ready() {
    const node = find();
    if (!node?.isConnected) {
      if (++attempts < 8) frame = requestAnimationFrame(ready);
      return;
    }
    started();
    if (
      matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)")
        .matches
    )
      return;
    node.setAttribute("data-arriving-message", "");
    const animation = node.animate(
      [
        { opacity: 0.2, transform: "translateY(12px)" },
        { opacity: 1, transform: "translateY(0px)" },
      ],
      { duration: 220, easing: "cubic-bezier(.2,.7,.2,1)" },
    );
    const clear = () => node.removeAttribute("data-arriving-message");
    animation.finished.then(clear, clear);
  }
  frame = requestAnimationFrame(ready);
  return () => cancelAnimationFrame(frame);
}
