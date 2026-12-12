export const sendArrivalMotion = { duration: 220, easing: "cubic-bezier(.28,.05,.23,1)" };

export function scheduleArrival(find, started, arrivalState) {
  let frame;
  let attempts = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)").matches;
  const waitUntil = performance.now() + 700;
  function ready() {
    const node = find();
    if (!node?.isConnected) {
      if (++attempts < 8) frame = requestAnimationFrame(ready);
      return;
    }
    const state = reduced ? "skip" : arrivalState(node);
    if (state === "waiting" && performance.now() < waitUntil) {
      frame = requestAnimationFrame(ready);
      return;
    }
    started();
    if (state === "skip" || state === "waiting") return;
    node.setAttribute("data-arriving-message", "");
    const frames = [
      { opacity: 0.2, transform: `translateY(${state.distance}px)` },
      { opacity: 1, transform: "translateY(0px)" },
    ];
    const animation = node.animate(frames, sendArrivalMotion);
    const time = node.nextElementSibling;
    const timestamp = time?.matches('.transcriptSentTime[data-sender="user"]')
      ? time.animate(frames, sendArrivalMotion)
      : null;
    const startTime = state.alongside?.startTime;
    if (startTime != null) {
      animation.startTime = startTime;
      if (timestamp) timestamp.startTime = startTime;
    }
    const clear = () => node.removeAttribute("data-arriving-message");
    animation.finished.then(clear, clear);
  }
  frame = requestAnimationFrame(ready);
  return () => cancelAnimationFrame(frame);
}
