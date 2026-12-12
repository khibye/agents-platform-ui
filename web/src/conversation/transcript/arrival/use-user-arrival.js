import { useLayoutEffect, useRef } from "react";
import { isArrival, latestUserKey, takeArrival } from "./intent";
import { scheduleArrival } from "./play";

export function useUserArrival({ id, turns, messageIndex }, feed) {
  const previous = useRef(null);
  const key = latestUserKey(messageIndex, turns);

  // Snapshot updates for this same message must not restart its frame wait.
  useLayoutEffect(() => {
    if (!isArrival(id, key, previous.current)) return;
    return scheduleArrival(
      () =>
        feed.current?.querySelector(`[data-turn-anchor="${CSS.escape(key)}"]`),
      () => takeArrival(id, key),
    );
  }, [id, key, feed]);

  useLayoutEffect(() => {
    previous.current = messageIndex ?? turns;
  }, [messageIndex, turns]);
}
