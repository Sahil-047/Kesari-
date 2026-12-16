/* When a video sitting can be asked for. Every time is India time. */

/** First and last hour a sitting can start in (each on the hour or half past). */
export const FIRST_HOUR = 11;
export const LAST_HOUR = 18;
/** Days of the week without sittings (0 is Sunday). */
const CLOSED = [1];
/** How far ahead the calendar goes. */
const DAYS_AHEAD = 90;

const DAY = 86_400_000;
const INDIA = 5.5 * 3_600_000;

/* Days are "2026-12-19" strings, worked out in UTC so no visitor's clock can shift them. */
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day: string, n: number) => new Date(at(day) + n * DAY).toISOString().slice(0, 10);

/** Today in India. */
export const today = () => new Date(Date.now() + INDIA).toISOString().slice(0, 10);

export const isOpen = (day: string, now: string) =>
  day > now && day <= addDays(now, DAYS_AHEAD) && !CLOSED.includes(new Date(at(day)).getUTCDay());

/** "2026-12" moved by n months. */
export const addMonths = (month: string, n: number) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};

export const lastMonth = (now: string) => addDays(now, DAYS_AHEAD).slice(0, 7);

/** A month's days, with empty places before the 1st so weeks begin on Monday. */
export function monthGrid(month: string): (string | null)[] {
  const first = `${month}-01`;
  const lead = (new Date(at(first)).getUTCDay() + 6) % 7;
  const days = Math.round((at(`${addMonths(month, 1)}-01`) - at(first)) / DAY);
  return [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => addDays(first, i))];
}

const format = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...o });
  return (day: string) => f.format(at(day));
};
export const monthName = format({ month: "long", year: "numeric" });
export const dayName = format({ weekday: "long", day: "numeric", month: "long" });

export const clockTime = (hour: number, minute: number) =>
  `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`;

/** The same moment on the visitor's own clock, or "" when they share India's time. */
export function localTime(day: string, hour: number, minute: number): string {
  const moment = new Date(at(day) + (hour * 60 + minute) * 60_000 - INDIA);
  if (moment.getTimezoneOffset() === -330) return "";
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(moment);
}
