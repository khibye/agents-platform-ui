import { useSyncExternalStore } from "react";
import { useLocale } from "../../../../i18n";
import { chatAge } from "./elapsed";

const listeners = new Set();
let timer;

function subscribe(listener) {
  listeners.add(listener);
  timer ??= window.setInterval(() => {
    for (const notify of listeners) notify();
  }, 1000);
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    window.clearInterval(timer);
    timer = undefined;
  };
}

export function ChatAge({ timestamp, estimated }) {
  const { formatDate, t } = useLocale();
  const age = useSyncExternalStore(subscribe, () => chatAge(timestamp, Date.now()));
  if (!age) {
    return (
      <span className="historyChatAge" role="note" aria-label={t("chat:history.sendTimeUnavailable")}>
        —
      </span>
    );
  }
  const date = new Date(timestamp);
  const formatted = formatDate(date, { dateStyle: "medium", timeStyle: "short" });
  return (
    <time
      className="historyChatAge"
      dir="ltr"
      dateTime={date.toISOString()}
      aria-label={estimated ? t("chat:history.estimatedSendTime", { date: formatted }) : formatted}
    >
      {age}
    </time>
  );
}
