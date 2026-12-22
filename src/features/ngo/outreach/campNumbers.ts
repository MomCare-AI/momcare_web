import type { AxisBar } from "@/shared/ui/charts";
import type { Camp } from "./types";

const SHORT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});

const when = (c: Camp) => new Date(c.starts_at).getTime();

/** Camps that were held and counted, oldest first. */
export const heldCamps = (camps: Camp[]) =>
  camps
    .filter((c) => c.status === "completed" && c.actual_attendance !== null)
    .sort((a, b) => when(a) - when(b));

/** Scheduled camps still to come, the next one first. */
export const comingCamps = (camps: Camp[], now: number = Date.now()) =>
  camps
    .filter(
      (c) => c.status === "scheduled" && new Date(c.ends_at).getTime() >= now
    )
    .sort((a, b) => when(a) - when(b));

/** Camps whose day has passed but nobody said yet how many people came. */
export const unrecordedCamps = (camps: Camp[], now: number = Date.now()) =>
  camps.filter(
    (c) => c.status === "scheduled" && new Date(c.ends_at).getTime() < now
  );

/**
 * One bar per held camp. The bar is as high as the larger of "expected" and
 * "came": who came, then either the people missing or the people over.
 */
export function attendanceBars(held: Camp[]): AxisBar[] {
  return held.map((c) => {
    const came = c.actual_attendance ?? 0;
    const expected = c.expected_attendance;
    return {
      key: c.id,
      label: SHORT.format(when(c)),
      title: c.title,
      parts: [
        { key: "came", value: Math.min(came, expected) },
        { key: "over", value: Math.max(0, came - expected) },
        { key: "missing", value: Math.max(0, expected - came) },
      ],
    };
  });
}

export function attendanceTotals(held: Camp[]) {
  const came = held.reduce((n, c) => n + (c.actual_attendance ?? 0), 0);
  const expected = held.reduce((n, c) => n + c.expected_attendance, 0);
  return {
    came,
    expected,
    percent: expected ? Math.round((came / expected) * 100) : null,
  };
}
