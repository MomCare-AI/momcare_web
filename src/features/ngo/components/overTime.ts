import type { AxisBar } from "@/shared/ui/charts";
import { startOfDay } from "./when";

/** How far back a chart over time looks: by day, by week or by month. */
export type Range = "30d" | "12w" | "12m";

export const RANGES: { value: Range; label: string }[] = [
  { value: "30d", label: "30 days" },
  { value: "12w", label: "12 weeks" },
  { value: "12m", label: "12 months" },
];

export const RANGE_AXIS: Record<Range, string> = {
  "30d": "Day",
  "12w": "Week starting",
  "12m": "Month",
};

const SHORT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});
const MONTH = new Intl.DateTimeFormat("en-GB", { month: "short" });
const MONTH_YEAR = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
});

interface Slot {
  from: number;
  /** Not included. */
  to: number;
  label: string;
  title: string;
}

/** The empty bars of a range, oldest first, the last one holding today. */
export function slotsOf(range: Range, now: number = Date.now()): Slot[] {
  const today = new Date(startOfDay(now));
  const shift = (days: number) =>
    new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + days
    ).getTime();
  if (range === "12m")
    return Array.from({ length: 12 }, (_, i) => {
      const from = new Date(today.getFullYear(), today.getMonth() - 11 + i, 1);
      const to = new Date(today.getFullYear(), today.getMonth() - 10 + i, 1);
      return {
        from: from.getTime(),
        to: to.getTime(),
        label: MONTH.format(from),
        title: MONTH_YEAR.format(from),
      };
    });
  if (range === "12w") {
    const monday = -((today.getDay() + 6) % 7);
    return Array.from({ length: 12 }, (_, i) => {
      const start = monday - 7 * (11 - i);
      const from = shift(start);
      return {
        from,
        to: shift(start + 7),
        label: SHORT.format(from),
        title: `${SHORT.format(from)} to ${SHORT.format(shift(start + 6))}`,
      };
    });
  }
  return Array.from({ length: 30 }, (_, i) => {
    const from = shift(i - 29);
    return {
      from,
      to: shift(i - 28),
      // Every fifth day is written, counted back from today.
      label: (29 - i) % 5 === 0 ? SHORT.format(from) : "",
      title: SHORT.format(from),
    };
  });
}

/** When the range starts, to filter a list or a count the same way. */
export const rangeStart = (range: Range, now?: number) =>
  slotsOf(range, now)[0].from;

/**
 * Counts `items` into the bars of a range, split by `keys`. With `amount` it
 * adds that up instead: tablets, not deliveries.
 */
export function barsOverTime<T, K extends string>(
  items: T[],
  range: Range,
  keys: readonly K[],
  at: (item: T) => string,
  keyOf: (item: T) => K,
  now?: number,
  amount: (item: T) => number = () => 1
): AxisBar[] {
  return slotsOf(range, now).map((slot) => {
    const inside = items.filter((item) => {
      const t = new Date(at(item)).getTime();
      return t >= slot.from && t < slot.to;
    });
    return {
      key: String(slot.from),
      label: slot.label,
      title: slot.title,
      parts: keys.map((key) => ({
        key,
        value: inside
          .filter((item) => keyOf(item) === key)
          .reduce((sum, item) => sum + amount(item), 0),
      })),
    };
  });
}
