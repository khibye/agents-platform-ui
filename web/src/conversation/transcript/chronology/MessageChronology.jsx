import { memo, useEffect, useState } from "react";
import { useLocale } from "../../../i18n";
import { calendarDay, calendarRelation } from "../model/chronology";
import "./chronology.css";

function localMidnight() {
  return new Date().setHours(0, 0, 0, 0);
}

export function useLocalDay() {
  const [day, setDay] = useState(localMidnight);
  useEffect(() => {
    let timer;
    const refresh = () => {
      clearTimeout(timer);
      const now = new Date();
      const today = now.setHours(0, 0, 0, 0);
      setDay(today);
      const tomorrow = now.setDate(now.getDate() + 1);
      timer = setTimeout(refresh, Math.max(0, tomorrow - Date.now()));
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return day;
}

export const MessageDay = memo(function MessageDay({ sentAt, today }) {
  const { t, formatDate } = useLocale();
  const date = new Date(sentAt);
  const relation = calendarRelation(date, new Date(today));
  const label = formatDate(date, { dateStyle: "long" });
  return (
    <div className="transcriptDay">
      <time dateTime={calendarDay(date)}>
        {relation ? t(`chat:chronology.${relation}`, { date: label }) : label}
      </time>
    </div>
  );
});

export const SentTime = memo(function SentTime({ sentAt, kind }) {
  const { formatDate } = useLocale();
  const date = new Date(sentAt);
  return (
    <time className="transcriptSentTime" data-sender={kind} dateTime={date.toISOString()} dir="auto">
      {formatDate(date, { timeStyle: "short" })}
    </time>
  );
});
