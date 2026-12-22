import type { AxisBar, Slice } from "@/shared/ui/charts";

import type { CaseStatus, HospitalCase } from "./types";

/** The steps an open case goes through, in order. */
export const STEPS: { status: CaseStatus; label: string }[] = [
  { status: "requested", label: "Requested" },
  { status: "accepted", label: "Accepted" },
  { status: "dispatched", label: "Dispatched" },
  { status: "en_route", label: "En route" },
  { status: "arrived", label: "Arrived" },
  { status: "handed_to_hospital", label: "Handed over" },
];

/** How far along the steps a case is: 1 for requested, 6 once handed over; 0 for one that ended. */
export const stepOf = (c: Pick<HospitalCase, "status">) =>
  STEPS.findIndex((s) => s.status === c.status) + 1;

/** Open cases at each step, critical ones on top. */
export const stepBars = (cases: HospitalCase[]): AxisBar[] =>
  STEPS.map(({ status, label }) => {
    const here = cases.filter((c) => c.status === status);
    return {
      key: status,
      label,
      parts: (["urgent", "critical"] as const).map((severity) => ({
        key: severity,
        value: here.filter((c) => c.severity === severity).length,
      })),
    };
  });

export const severityShare = (cases: HospitalCase[]): Slice[] => [
  {
    key: "critical",
    label: "Critical",
    value: cases.filter((c) => c.severity === "critical").length,
    tone: "high",
  },
  {
    key: "urgent",
    label: "Urgent",
    value: cases.filter((c) => c.severity === "urgent").length,
    tone: "medium",
  },
];

/** The middle time in seconds; null when no case has got that far. */
export function typicalSeconds(
  cases: HospitalCase[],
  step: keyof HospitalCase["response_times"]
): number | null {
  const seconds = cases
    .map((c) => c.response_times[step])
    .filter((x): x is number => x !== null && x !== undefined)
    .sort((a, b) => a - b);
  if (seconds.length === 0) return null;
  const mid = Math.floor(seconds.length / 2);
  return seconds.length % 2
    ? seconds[mid]
    : (seconds[mid - 1] + seconds[mid]) / 2;
}

/** Open cases, the one asked for first at the top: who has waited longest for her ambulance. */
export const longestOpen = <T extends Pick<HospitalCase, "status" | "timings">>(
  cases: T[],
  n: number
): T[] =>
  cases
    .filter((c) => stepOf(c) > 0)
    .sort((a, b) =>
      (a.timings.requested_at ?? "").localeCompare(b.timings.requested_at ?? "")
    )
    .slice(0, n);
