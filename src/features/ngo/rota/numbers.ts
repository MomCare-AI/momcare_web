import type { AxisBar } from "@/shared/ui/charts";
import { clock, day as dayName } from "../components/when";
import { dayString } from "../outreach/dates";
import type { Shift, TrainingRecord } from "./types";

/**
 * Where a shift lies on that day's line, in percent. A shift that began the
 * day before, or ends the day after, is cut at midnight.
 */
export function onDay(
  shift: Pick<Shift, "starts_at" | "ends_at">,
  day: string
): { left: number; width: number } {
  const from = new Date(`${day}T00:00:00`);
  const to = new Date(from);
  to.setDate(to.getDate() + 1);
  const length = to.getTime() - from.getTime();
  const at = (iso: string) =>
    Math.min(
      1,
      Math.max(0, (new Date(iso).getTime() - from.getTime()) / length)
    );
  const left = at(shift.starts_at);
  return { left: left * 100, width: (at(shift.ends_at) - left) * 100 };
}

/**
 * A shift's hours as the row prints them. The date is named when the shift
 * starts on another day than the one on screen, so a shift the server lists
 * for that day but that falls outside it never looks like a twin.
 */
export function shiftHours(
  shift: Pick<Shift, "starts_at" | "ends_at">,
  day: string
): string {
  const hours = `${clock(shift.starts_at)} to ${clock(shift.ends_at)}`;
  return dayString(new Date(shift.starts_at)) === day
    ? hours
    : `${dayName(shift.starts_at)}, ${hours}`;
}

const BUCKETS: { key: string; label: string; title: string; to: number }[] = [
  { key: "30", label: "30 days", title: "Runs out within 30 days", to: 30 },
  { key: "90", label: "3 months", title: "Runs out in 1 to 3 months", to: 91 },
  {
    key: "180",
    label: "6 months",
    title: "Runs out in 3 to 6 months",
    to: 182,
  },
  { key: "365", label: "1 year", title: "Runs out in 6 to 12 months", to: 365 },
  {
    key: "later",
    label: "Later",
    title: "Runs out after a year",
    to: Infinity,
  },
];

/** When the certificates run out, the ones already out of date first. */
export function expiryBars(records: TrainingRecord[]): AxisBar[] {
  const dated = records.filter((r) => r.days_to_expiry !== null);
  const bar = (
    key: string,
    label: string,
    title: string,
    inside: TrainingRecord[]
  ): AxisBar => ({
    key,
    label,
    title,
    parts: [
      {
        key: "expired",
        value: inside.filter((r) => r.status === "expired").length,
      },
      {
        key: "expiring",
        value: inside.filter((r) => r.status === "expiring").length,
      },
      {
        key: "valid",
        value: inside.filter(
          (r) => r.status !== "expired" && r.status !== "expiring"
        ).length,
      },
    ],
  });
  let from = 0;
  return [
    bar(
      "past",
      "Already out",
      "Already out of date",
      dated.filter((r) => r.days_to_expiry! < 0)
    ),
    ...BUCKETS.map((b) => {
      const low = from;
      from = b.to;
      return bar(
        b.key,
        b.label,
        b.title,
        dated.filter(
          (r) => r.days_to_expiry! >= low && r.days_to_expiry! < b.to
        )
      );
    }),
    bar(
      "never",
      "Never",
      "Does not expire",
      records.filter((r) => r.days_to_expiry === null)
    ),
  ];
}
