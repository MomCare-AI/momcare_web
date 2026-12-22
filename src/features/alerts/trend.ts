import type { AxisBar } from "@/shared/ui/charts";
import type { Alert } from "./types";

const DAY = 24 * 3_600_000;

const dayKey = (at: Date) =>
  `${at.getFullYear()}-${at.getMonth() + 1}-${at.getDate()}`;

/** The last `days` calendar days, today included, oldest first. */
function lastDays(days: number, now: number): Date[] {
  const today = new Date(now);
  return Array.from(
    { length: days },
    (_, i) =>
      new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - (days - 1 - i)
      )
  );
}

const say = (at: Date, options: Intl.DateTimeFormatOptions) =>
  at.toLocaleDateString("en-GB", options);

/** Alerts raised on each day, split by level, with a few day names under them. */
export function alertDays(
  alerts: Alert[],
  days: number,
  now = Date.now()
): AxisBar[] {
  const every = days <= 7 ? 1 : days <= 14 ? 2 : 5;
  return lastDays(days, now).map((day, i) => {
    const here = alerts.filter(
      (alert) => dayKey(new Date(alert.raised_at)) === dayKey(day)
    );
    return {
      key: dayKey(day),
      // Counted from today back, so today always has its name.
      label:
        (days - 1 - i) % every === 0
          ? say(
              day,
              days <= 7
                ? { weekday: "short" }
                : { day: "numeric", month: "short" }
            )
          : "",
      title: say(day, { weekday: "short", day: "numeric", month: "short" }),
      // One bar per day: how many came in. The split by level is on the
      // Risk levels card, so this one reads at a glance.
      parts: [{ key: "raised", value: here.length }],
    };
  });
}

/** Alerts raised inside the last `days` calendar days. */
export function raisedWithin(alerts: Alert[], days: number, now = Date.now()) {
  const start = lastDays(days, now)[0].getTime();
  return alerts.filter((a) => new Date(a.raised_at).getTime() >= start);
}

/** The middle time from raised to acknowledged, in minutes; null for none. */
export function typicalAnswer(alerts: Alert[]): number | null {
  const taken = alerts
    .filter((a) => a.acknowledged_at)
    .map(
      (a) =>
        (new Date(a.acknowledged_at!).getTime() -
          new Date(a.raised_at).getTime()) /
        60_000
    )
    .sort((a, b) => a - b);
  if (taken.length === 0) return null;
  const middle = Math.floor(taken.length / 2);
  return Math.round(
    taken.length % 2 ? taken[middle] : (taken[middle - 1] + taken[middle]) / 2
  );
}

/** "35m", "4h", "2d": the short form a headline number needs. */
export function shortTime(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 48 * 60) return `${Math.round(minutes / 60)}h`;
  return `${Math.round(minutes / 1440)}d`;
}

export const TREND_DAYS = 30;
export const trendStart = (now = Date.now()) => now - (TREND_DAYS + 1) * DAY;

export const ALERT_SERIES = [
  { key: "raised", label: "Alerts raised", tone: "main" as const },
];
