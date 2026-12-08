import type { DaySummary, DoseState } from "./types";

export const DOSE_BADGE: Record<DoseState, string> = {
  taken: "mc-badge-stable",
  skipped: "mc-badge-medium",
  missed: "mc-badge-high",
  pending: "mc-badge-neutral",
};

export const DOSE_LABEL: Record<DoseState, string> = {
  taken: "Taken",
  skipped: "Skipped",
  missed: "Not confirmed",
  pending: "Not yet due",
};

export const DAY_BADGE: Record<DaySummary, string> = {
  taken: "mc-badge-stable",
  missed: "mc-badge-high",
  pending: "mc-badge-neutral",
  none: "mc-badge-neutral",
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

export const describeSchedule = (
  times: string[],
  start: string,
  end: string | null
) =>
  `Every day at ${[...times].sort().join(", ")} · from ${start}${end ? ` to ${end}` : ""}`;
