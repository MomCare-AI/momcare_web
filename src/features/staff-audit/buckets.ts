/**
 * Monitoring time as a chart: the report's days gathered into days, weeks or
 * months, with every quiet one kept so a gap looks like a gap.
 */
import type { AxisBar } from "@/shared/ui/charts";

import type { MonitoringTimeDistributionPoint } from "./types";

export type Bucket = "day" | "week" | "month";

const DAY = 86_400_000;
/** The start of a calendar day, from "2026-12-22" or a full timestamp. */
const dayOf = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00`);
const key = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const short = (d: Date) =>
  `${d.getDate()} ${d.toLocaleDateString("en-US", { month: "short" })}`;

/** Which gatherings make a readable chart of this many days; the first is the best fit. */
export function bucketsFor(days: number): Bucket[] {
  if (days <= 8) return ["day"];
  if (days <= 31) return ["day", "week"];
  if (days <= 190) return ["week", "month"];
  return ["month"];
}

/** The first day of the day, week (Monday) or month this day belongs to. */
function startOf(d: Date, bucket: Bucket): Date {
  if (bucket === "day") return d;
  if (bucket === "month") return new Date(d.getFullYear(), d.getMonth(), 1);
  return new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate() - ((d.getDay() + 6) % 7)
  );
}

const next = (d: Date, bucket: Bucket) =>
  bucket === "month"
    ? new Date(d.getFullYear(), d.getMonth() + 1, 1)
    : new Date(
        d.getFullYear(),
        d.getMonth(),
        d.getDate() + (bucket === "week" ? 7 : 1)
      );

/** One bar per day, week or month of the period, in minutes or (when there is a lot) hours. */
/** Most dates written under the time axis. */
const LABELS = 8;

export function timeBars(
  points: MonitoringTimeDistributionPoint[],
  period: { start: string; end: string },
  bucket: Bucket
): { bars: AxisBar[]; unit: "Minutes" | "Hours" } {
  const seconds = new Map<string, number>();
  for (const p of points) {
    const at = key(startOf(dayOf(p.date), bucket));
    seconds.set(at, (seconds.get(at) ?? 0) + p.seconds);
  }
  const hours = Math.max(0, ...seconds.values()) > 4 * 3600;
  const size = hours ? 3600 : 60;
  const bars: AxisBar[] = [];
  const last = dayOf(period.end);
  for (
    let at = startOf(dayOf(period.start), bucket);
    at <= last;
    at = next(at, bucket)
  ) {
    const end = new Date(next(at, bucket).getTime() - DAY / 2);
    bars.push({
      key: key(at),
      label:
        bucket === "month"
          ? at.toLocaleDateString("en-US", { month: "short" })
          : short(at),
      title:
        bucket === "month"
          ? at.toLocaleDateString("en-US", { month: "long", year: "numeric" })
          : bucket === "week"
            ? `${short(at)} to ${short(end)}`
            : `${short(at)} ${at.getFullYear()}`,
      parts: [
        {
          key: "time",
          value: Math.round(((seconds.get(key(at)) ?? 0) / size) * 10) / 10,
        },
      ],
    });
  }
  // A month of days cannot all be named under the axis on a phone: every few
  // bars keeps its date and the rest name theirs on hover and to a screen reader.
  const every = Math.ceil(bars.length / LABELS);
  if (every > 1)
    bars.forEach((bar, i) => {
      if (i % every !== 0) bar.label = "";
    });
  return { bars, unit: hours ? "Hours" : "Minutes" };
}
