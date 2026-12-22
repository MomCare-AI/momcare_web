import type { AxisBar } from "@/shared/ui/charts";
import type { BandStatus, NgoCounts } from "../types";
import { BAND_NEEDS_LOOK, BAND_ORDER, BAND_STATUS } from "./bandStatus";

export type BandSet = "all" | "lent" | "here";

const LENT: BandStatus[] = [
  "deployed",
  "offline",
  "low_battery",
  "recall_pending",
];

/** The statuses each choice covers: out with someone, or here with the NGO. */
export function statusesIn(set: BandSet): BandStatus[] {
  if (set === "all") return BAND_ORDER;
  return BAND_ORDER.filter((s) => LENT.includes(s) === (set === "lent"));
}

const sum = (counts: NgoCounts["bands"], statuses: BandStatus[]) =>
  statuses.reduce((n, s) => n + (counts[s] ?? 0), 0);

export interface BandPicture {
  bars: AxisBar[];
  total: number;
  /** In stock now, so it can be lent today. */
  free: number;
  needLook: number;
}

/** One bar per status, and the numbers that go with the same choice. */
export function bandPicture(
  counts: NgoCounts["bands"],
  set: BandSet
): BandPicture {
  const statuses = statusesIn(set);
  return {
    bars: statuses.map((s) => ({
      key: s,
      // On this chart a band that is lent out but offline, low or recalled has
      // its own bar, so "Deployed" here means only the ones still sending.
      label: s === "deployed" ? "Deployed, sending" : BAND_STATUS[s].label,
      parts: [{ key: s, value: counts[s] ?? 0 }],
    })),
    total: sum(counts, statuses),
    free: statuses.includes("in_stock") ? (counts.in_stock ?? 0) : 0,
    needLook: sum(
      counts,
      statuses.filter((s) => BAND_NEEDS_LOOK.includes(s))
    ),
  };
}

export type StepKey =
  | "emergencies"
  | "overdue"
  | "pending"
  | "awaiting"
  | "bands"
  | "returns"
  | "unassigned";

export interface Step {
  key: StepKey;
  count: number;
}

/** What is waiting for someone now, the most urgent first. Nothing at zero. */
export function nextSteps(c: NgoCounts): Step[] {
  const steps: Step[] = [
    { key: "emergencies", count: c.emergenciesIncoming },
    { key: "overdue", count: c.tasksOverdue },
    { key: "pending", count: c.applications.pending },
    { key: "awaiting", count: c.applications.awaitingBand },
    { key: "bands", count: sum(c.bands, BAND_NEEDS_LOOK) },
    { key: "returns", count: c.loansDueThisWeek },
    { key: "unassigned", count: c.tasksUnassigned },
  ];
  return steps.filter((s) => s.count > 0);
}
