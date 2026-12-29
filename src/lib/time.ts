// Bangladesh is UTC+6 all year, with no daylight saving.
const OFFSET = 6 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
const MINUTE = 60 * 1000;

export const REPLY_WINDOW = DAY;

export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function startOfDay(ms: number): number {
  return Math.floor((ms + OFFSET) / DAY) * DAY - OFFSET;
}

export function isShopOpen(now: number, openTime: string, closeTime: string): boolean {
  const minute = Math.floor((now - startOfDay(now)) / MINUTE);
  const open = toMinutes(openTime);
  const close = toMinutes(closeTime);
  if (open === close) return true;
  return open < close ? minute >= open && minute < close : minute >= open || minute < close;
}

/** From the last closing time to the last opening time. */
export function lastNight(now: number, openTime: string, closeTime: string) {
  let end = startOfDay(now) + toMinutes(openTime) * MINUTE;
  if (end > now) end -= DAY;
  let start = startOfDay(end) + toMinutes(closeTime) * MINUTE;
  if (start >= end) start -= DAY;
  return { start, end };
}

/** A clock time inside last night, for example "23:42" or "01:15". */
export function duringLastNight(now: number, time: string, openTime = "10:00", closeTime = "22:00") {
  const { start } = lastNight(now, openTime, closeTime);
  let at = startOfDay(start) + toMinutes(time) * MINUTE;
  if (at < start) at += DAY;
  return at;
}

const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Dhaka",
  hour: "numeric",
  minute: "2-digit",
});
const day = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  day: "numeric",
  month: "short",
});

export function formatClock(at: string | number): string {
  return clock.format(new Date(at)).replace(/\s/g, " ").toLowerCase();
}

export function formatWhen(at: string | number, now: number): string {
  const ms = new Date(at).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(ms)) / DAY);
  if (days === 0) return formatClock(ms);
  if (days === 1) return `Yesterday, ${formatClock(ms)}`;
  if (days === -1) return `Tomorrow, ${formatClock(ms)}`;
  return `${day.format(new Date(ms))}, ${formatClock(ms)}`;
}

/** Value for a datetime-local input, in Bangladesh time. */
export const toDhakaInput = (ms: number) => new Date(ms + OFFSET).toISOString().slice(0, 16);
export const fromDhakaInput = (value: string) => new Date(`${value}:00+06:00`).getTime();

/** For use in the middle of a sentence. */
export function formatWhenInline(at: string | number, now: number): string {
  return formatWhen(at, now).replace(/^(Yesterday|Tomorrow)/, (word) => word.toLowerCase());
}

/** "22:00" becomes "10 pm". */
export function formatHour(time: string): string {
  const total = toMinutes(time);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const suffix = hours >= 12 ? "pm" : "am";
  const base = hours % 12 === 0 ? 12 : hours % 12;
  return minutes ? `${base}:${String(minutes).padStart(2, "0")} ${suffix}` : `${base} ${suffix}`;
}

export function formatWait(since: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - new Date(since).getTime()) / MINUTE));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ${minutes % 60} min`;
  const days = Math.floor(hours / 24);
  return `${days} d ${hours % 24} h`;
}
