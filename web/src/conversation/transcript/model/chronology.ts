export function calendarDay(date: Date) {
  const twoDigits = (number: number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}

export function calendarRelation(date: Date, now: Date) {
  const day = calendarDay(date);
  if (day === calendarDay(now)) return "today";
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  return day === calendarDay(yesterday) ? "yesterday" : null;
}

export function messageDayStarts(rows: { message?: { sentAt: number | null } }[]) {
  let previousDay: string | undefined;
  return rows.map(({ message }) => {
    const sentAt = message?.sentAt;
    if (sentAt == null) return null;
    const day = calendarDay(new Date(sentAt));
    if (day === previousDay) return null;
    previousDay = day;
    return sentAt;
  });
}
