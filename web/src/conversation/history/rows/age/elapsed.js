const minute = 60;
const hour = 60 * minute;
const day = 24 * hour;
const week = 7 * day;
const month = 30 * day;
const year = 365 * day;

export function chatAge(timestamp, now) {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return "";
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (seconds < hour) return `${Math.floor(seconds / minute)}m`;
  if (seconds < day) return `${Math.floor(seconds / hour)}h`;
  if (seconds < week) return `${Math.floor(seconds / day)}d`;
  if (seconds < month) return `${Math.floor(seconds / week)}w`;
  if (seconds < year) return `${Math.min(11, Math.floor(seconds / month))}mo`;
  return `${Math.floor(seconds / year)}y`;
}
