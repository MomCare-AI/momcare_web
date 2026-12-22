import type { AxisBar } from "@/shared/ui/charts";

import { dayOffset } from "./when";

/** The time ranges a "per day" chart offers. */
export const DAY_RANGES = [
  { value: "7", label: "7 days" },
  { value: "14", label: "14 days" },
  { value: "30", label: "30 days" },
];

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const WEEKDAYS = "Sun Mon Tue Wed Thu Fri Sat".split(" ");

/** Rows of the last `days` days, today included, in the viewer's own calendar. */
export const within = <T>(
  rows: T[],
  days: number,
  at: (row: T) => string,
  now: number = Date.now()
): T[] =>
  rows.filter((row) => {
    const offset = dayOffset(at(row), now);
    return offset <= 0 && offset > -days;
  });

/** One bar for each of the last `days` days, today at the right, split by `keyOf`. */
export function dayBars<T>(
  rows: T[],
  {
    days,
    at,
    keys,
    keyOf,
    title,
    now = Date.now(),
  }: {
    days: number;
    at: (row: T) => string;
    /** Bottom to top. */
    keys: string[];
    keyOf: (row: T) => string;
    /** What a bar counts, for its tooltip: "Reports". */
    title?: string;
    now?: number;
  }
): AxisBar[] {
  const every = days <= 7 ? 1 : days <= 14 ? 2 : 5;
  return Array.from({ length: days }, (_, i) => {
    const back = days - 1 - i;
    const d = new Date(now);
    d.setDate(d.getDate() - back);
    const date = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
    const name = WEEKDAYS[d.getDay()];
    const here = rows.filter((row) => dayOffset(at(row), now) === -back);
    return {
      key: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`,
      label:
        back % every !== 0
          ? ""
          : back === 0
            ? "Today"
            : days <= 7
              ? name
              : date,
      title: `${title ? `${title}, ` : ""}${back === 0 ? "today" : `${name} ${date}`}`,
      parts: keys.map((key) => ({
        key,
        value: here.filter((row) => keyOf(row) === key).length,
      })),
    };
  });
}

/** How often each thing was named, the most frequent first. */
export function ranked<T>(
  things: T[],
  keyOf: (thing: T) => string,
  labelOf: (thing: T) => string
): { key: string; label: string; value: number }[] {
  const found = new Map<string, { label: string; value: number }>();
  for (const thing of things) {
    const key = keyOf(thing);
    const row = found.get(key) ?? { label: labelOf(thing), value: 0 };
    row.value += 1;
    found.set(key, row);
  }
  return [...found]
    .map(([key, row]) => ({ key, ...row }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}
