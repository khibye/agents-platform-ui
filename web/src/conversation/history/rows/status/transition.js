// Only compare committed History rows from the session cache. A first detail
// snapshot can replace a running summary with an already completed chat.
export function finishedInView(previous, next) {
  return Boolean(
    previous?.state === "running" &&
    next.state === "completed" &&
    next.runId &&
    previous.runId === next.runId &&
    previous.id === next.id &&
    previous.loaded === next.loaded,
  );
}

// Keep the same receipt while details or older pages arrive. Replacing it
// would restart the check animation and its dismissal timer.
export function rowTransition(previous, { id, runId, state, loaded }) {
  if (
    previous?.id === id &&
    previous.runId === runId &&
    previous.state === state &&
    (state !== "running" || previous.loaded === loaded)
  )
    return previous;
  const next = { id, runId, state, loaded };
  return { ...next, ready: finishedInView(previous, next) };
}
