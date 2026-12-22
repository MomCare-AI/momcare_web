import { VITALS, type VitalKey } from "@/features/monitoring/readingLevels";
import type { VitalReading } from "@/features/monitoring/types";

/** The sums behind the record's Overview, over readings the page already has. */

const DAY = 86_400_000;

export interface MonthAverage {
  key: VitalKey;
  label: string;
  unit: string;
  value: number;
  second: number | null;
  /** How many readings are in it. */
  count: number;
  /** Against the 30 days before; null when nothing was measured then. */
  change: number | null;
}

const mean = (values: number[]) =>
  values.reduce((sum, v) => sum + v, 0) / values.length;
const tidy = (n: number) => Math.round(n * 10) / 10;

/** The average of every vital over the last 30 days, and how it moved. */
export function monthAverages(
  readings: VitalReading[],
  now: number
): MonthAverage[] {
  return VITALS.flatMap((vital) => {
    const between = (from: number, to: number) =>
      readings.flatMap((r) => {
        const at = new Date(r.recorded_at).getTime();
        const found = at > from && at <= to ? vital.read(r) : null;
        return found ? [found] : [];
      });
    const month = between(now - 30 * DAY, now);
    if (month.length === 0) return [];
    const before = between(now - 60 * DAY, now - 30 * DAY);
    const value = mean(month.map((m) => m.value));
    const seconds = month.flatMap((m) => (m.second === null ? [] : [m.second]));
    return [
      {
        key: vital.key,
        label: vital.label,
        unit: vital.unit,
        // A blood pressure is read out in whole numbers.
        value: seconds.length ? Math.round(value) : tidy(value),
        second: seconds.length ? Math.round(mean(seconds)) : null,
        count: month.length,
        change: before.length
          ? tidy(value - mean(before.map((m) => m.value)))
          : null,
      },
    ];
  });
}

/** How many readings arrived on each of the last `days` days, oldest first. */
export function readingsPerDay(
  readings: VitalReading[],
  days: number,
  now: number
): { at: number; count: number }[] {
  const midnight = new Date(now).setHours(0, 0, 0, 0);
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(midnight);
    day.setDate(day.getDate() - (days - 1 - i));
    const next = new Date(day);
    next.setDate(next.getDate() + 1);
    return {
      at: day.getTime(),
      count: readings.filter((r) => {
        const at = new Date(r.recorded_at).getTime();
        return at >= day.getTime() && at < next.getTime();
      }).length,
    };
  });
}

export const countSince = (readings: VitalReading[], from: number) =>
  readings.filter((r) => new Date(r.recorded_at).getTime() >= from).length;
