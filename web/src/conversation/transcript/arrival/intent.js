const pending = new Map();

export function expectArrival(id, previous) {
  pending.set(id, { previous, at: Date.now() });
  if (pending.size > 32) pending.delete(pending.keys().next().value);
}

export function hasArrival(id, key) {
  const value = pending.get(id);
  return Boolean(
    value && key && value.previous !== key && Date.now() - value.at < 30_000,
  );
}

export function cancelArrival(id) {
  pending.delete(id);
}

export function takeArrival(id, key) {
  if (!hasArrival(id, key)) return false;
  cancelArrival(id);
  return true;
}

// The user-turn index spans every history page, even when its bodies are unloaded.
export function latestUserKey(index, turns) {
  if (index) return index.at(-1)?.key;
  return turns.findLast((turn) => turn.user !== undefined)?.key;
}

export function isArrival(id, key, previousTurns, editReplacement = false) {
  if (!key) return false;
  if (hasArrival(id, key)) return true;
  return (
    !editReplacement && previousTurns !== null && !previousTurns.some((turn) => turn.key === key)
  );
}
