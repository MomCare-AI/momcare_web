import { formatDay } from "@/shared/lib/zoned";
import { relativeTime } from "@/shared/lib/relativeTime";

const DAY = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const CLOCK = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const PLAIN_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** `22 Dec 2026`. A plain calendar date is never moved by the viewer's zone. */
export function day(iso: string | null | undefined): string {
  if (!iso) return "";
  return PLAIN_DATE.test(iso) ? formatDay(iso) : DAY.format(new Date(iso));
}

/** `09:30`, in the viewer's own time. */
export const clock = (iso: string) => CLOCK.format(new Date(iso));

/** `22 Dec 2026, 09:30`. */
export const dayTime = (iso: string | null | undefined) =>
  iso ? `${day(iso)}, ${clock(iso)}` : "";

/** `6 hr ago`, or the date once that says more. */
export function ago(iso: string, now: number = Date.now()): string {
  const days = (now - new Date(iso).getTime()) / 86_400_000;
  return days > 30 ? day(iso) : relativeTime(iso, now);
}

/** Midnight at the start of that day, in the viewer's zone. */
export function startOfDay(at: Date | number | string): number {
  const d = new Date(at);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Whole calendar days from today to `iso`: 0 today, 1 tomorrow, -1 yesterday. */
export function daysFromToday(iso: string, now: number = Date.now()): number {
  const target = PLAIN_DATE.test(iso) ? `${iso}T00:00:00` : iso;
  return Math.round((startOfDay(target) - startOfDay(now)) / 86_400_000);
}

/** `Today`, `Tomorrow`, `Yesterday`, else the date. */
export function dayWord(iso: string, now: number = Date.now()): string {
  const days = daysFromToday(iso, now);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  return day(iso);
}
