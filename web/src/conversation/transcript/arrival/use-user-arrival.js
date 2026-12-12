import { useLayoutEffect, useRef } from "react";
import { isArrival, latestUserKey, takeArrival } from "./intent";
import { scheduleArrival } from "./play";

export function useUserArrival({ id, turns, messageIndex, messagePage }, feed, arrivalState) {
  const previous = useRef(null);
  const key = latestUserKey(messageIndex, turns);
  const generation = messagePage?.generation;

  // Snapshot updates for this same message must not restart its frame wait.
  useLayoutEffect(() => {
    const prior = previous.current;
    const editReplacement = prior?.generation != null && generation != null &&
      prior.generation !== generation;
    if (!isArrival(id, key, prior?.turns ?? null, editReplacement)) return;
    return scheduleArrival(
      () =>
        feed.current?.querySelector(`[data-turn-anchor="${CSS.escape(key)}"]`),
      () => takeArrival(id, key),
      arrivalState,
    );
  }, [id, key, generation, feed, arrivalState]);

  useLayoutEffect(() => {
    previous.current = { turns: messageIndex ?? turns, generation };
  }, [messageIndex, turns, generation]);
}
