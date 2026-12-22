import { formatDay } from "@/shared/lib/zoned";
import type { AxisBar } from "@/shared/ui/charts";

import type { DaySummary, DoseState, ExerciseLog, TimelineDay } from "./types";

/** The order a day's doses stack in on the chart, and the order they are counted. */
export const DOSE_ORDER: DoseState[] = [
  "taken",
  "skipped",
  "missed",
  "pending",
];

export const DOSE_LABEL: Record<DoseState, string> = {
  taken: "Taken",
  skipped: "Skipped",
  missed: "Not confirmed",
  pending: "Not yet due",
};

export const DAY_LABEL: Record<DaySummary, string> = {
  taken: "All taken",
  missed: "A dose missed",
  pending: "Today, still running",
  none: "No doses",
};

export const RANGES = [
  { days: 14, label: "Last 14 days" },
  { days: 30, label: "Last 30 days" },
  { days: 60, label: "Last 60 days" },
  { days: 92, label: "Last 92 days" },
] as const;

export const MAX_TIMES = 6;

/** Medicines are reminded at most six times a day, once each at a 24-hour `HH:MM`. */
export function checkTimes(times: string[]): string | null {
  if (times.length === 0) return "Add at least one time.";
  if (times.some((t) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))
    return "Fill in every time.";
  if (new Set(times).size !== times.length)
    return "Each time can appear only once.";
  return null;
}

/** "Every day from 1 Dec 2026", with the end when there is one. The times are shown beside it. */
export const scheduleSpan = (start: string, end: string | null) =>
  `Every day from ${formatDay(start)}${end ? ` to ${formatDay(end)}` : ""}`;

const DAY = 86_400_000;

const short = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });

/** A name under every bar, or every few on a long period; the newest is always named. */
const every = (count: number) => (count <= 16 ? 1 : count <= 31 ? 4 : 7);

/** One bar a day, oldest first: her doses split by what became of them. */
export function doseBars(days: TimelineDay[]): AxisBar[] {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const step = every(sorted.length);
  return sorted.map((d, i) => ({
    key: d.date,
    label: (sorted.length - 1 - i) % step ? "" : short(d.date),
    title: formatDay(d.date),
    parts: DOSE_ORDER.map((state) => ({
      key: state,
      value: d.doses.filter((x) => x.status === state).length,
    })),
  }));
}

/** One bar for each day from `from` to `to`: the activities she marked done and not done. */
export function exerciseBars(
  logs: ExerciseLog[],
  from: string,
  to: string
): AxisBar[] {
  const start = new Date(`${from}T00:00:00Z`).getTime();
  const end = new Date(`${to}T00:00:00Z`).getTime();
  const total = Math.max(0, Math.round((end - start) / DAY) + 1);
  // Two days apart at the least: the exercise card is narrow.
  const step = Math.max(2, every(total));
  return Array.from({ length: total }, (_, i) => {
    const date = new Date(start + i * DAY).toISOString().slice(0, 10);
    const that = logs.filter((l) => l.date === date);
    return {
      key: date,
      label: (total - 1 - i) % step ? "" : short(date),
      title: formatDay(date),
      parts: [
        { key: "done", value: that.filter((l) => l.done).length },
        { key: "not", value: that.filter((l) => !l.done).length },
      ],
    };
  });
}
