/** Pakistan time (PKT): UTC+5, no daylight saving. Never slice toISOString() for "today". */
export const PKT_OFFSET_MINUTES = 5 * 60;
const MS_PER_MINUTE = 60_000;
export const MS_PER_DAY = 86_400_000;

/** An ISO calendar date, "YYYY-MM-DD". */
export type IsoDate = string;

export function pktDateString(instant: Date): IsoDate {
  return new Date(instant.getTime() + PKT_OFFSET_MINUTES * MS_PER_MINUTE).toISOString().slice(0, 10);
}

export function todayPkt(now: Date = new Date()): IsoDate {
  return pktDateString(now);
}

function dayNumber(date: IsoDate): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / MS_PER_DAY;
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return dayNumber(to) - dayNumber(from);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return new Date((dayNumber(date) + days) * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Last calendar day of a month; medicine packs say "EXP 12/2026", which means the end of December. */
export function endOfMonth(year: number, month: number): IsoDate {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "7 Dec" */
export function formatDayMonth(date: IsoDate): string {
  const [, m, d] = date.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

/** "Mon 7 Dec" */
export function formatWeekdayDayMonth(date: IsoDate): string {
  const weekday = new Date(dayNumber(date) * MS_PER_DAY).getUTCDay();
  return `${WEEKDAYS[weekday]} ${formatDayMonth(date)}`;
}

/** "Dec 2026" — how expiry is printed on a pack. */
export function formatMonthYear(date: IsoDate): string {
  const [y, m] = date.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}
