/**
 * Pure aggregation functions — every chart/KPI on the Reports page is one of
 * these run over data an existing endpoint already returns in bulk. No
 * network calls here, no framework: fixture arrays in, computed shapes out,
 * which is what makes these trivially testable (see aggregate.test.ts).
 */

import type { Device } from "@/features/monitoring/types";
import {
  latestRisk,
  type PatientListItem,
  type WorklistResponse,
} from "@/features/patients/types";
import type { Alert } from "@/features/alerts/types";
import type { ChartTone, Slice } from "@/shared/ui/charts";
import type {
  AlertMetrics,
  DistributionSlice,
  RiskDistribution,
  WorklistGap,
} from "../types";

const PREGNANCY_STATUS_META: Record<
  string,
  { label: string; tone: ChartTone }
> = {
  active: { label: "Active", tone: "main" },
  delivered: { label: "Delivered", tone: "lime" },
  miscarriage: { label: "Miscarriage", tone: "none" },
  termination: { label: "Termination", tone: "none" },
  stillbirth: { label: "Stillbirth", tone: "none" },
  ended_other: { label: "Ended — other", tone: "none" },
};

export function aggregatePregnancyStatus(
  patients: PatientListItem[]
): DistributionSlice[] {
  const counts = new Map<string, number>();
  let none = 0;
  for (const p of patients) {
    if (!p.pregnancy_status) {
      none += 1;
      continue;
    }
    counts.set(p.pregnancy_status, (counts.get(p.pregnancy_status) ?? 0) + 1);
  }
  const slices: DistributionSlice[] = Array.from(counts.entries()).map(
    ([key, count]) => ({
      key,
      label: PREGNANCY_STATUS_META[key]?.label ?? key,
      count,
      tone: PREGNANCY_STATUS_META[key]?.tone ?? "none",
    })
  );
  if (none > 0) {
    slices.push({
      key: "none",
      label: "No pregnancy recorded",
      count: none,
      tone: "none",
    });
  }
  return slices;
}

/**
 * The Overview page's risk donut, computed client-side now that
 * `/api/dashboard/summary/` is gone — same shape and same computation
 * (`needing_attention` = high + medium) the old endpoint used. Scoped to
 * *active* pregnancies only, matching the old endpoint's own framing
 * ("active pregnancies by current risk level") — a patient who delivered
 * or miscarried isn't "active" any more, and counting her risk level here
 * would overstate how many pregnancies actually need eyes on them today.
 */
export function aggregateRiskLevels(
  patients: PatientListItem[]
): RiskDistribution {
  const active = patients.filter((p) => p.pregnancy_status === "active");
  const counts = { high: 0, medium: 0, low: 0, not_assessed: 0 };
  for (const p of active) {
    const key = latestRisk(p) ?? "not_assessed";
    if (key in counts) counts[key as keyof typeof counts] += 1;
  }
  return {
    ...counts,
    total: active.length,
    needing_attention: counts.high + counts.medium,
  };
}

const WORKLIST_REASON_LABELS: Record<string, string> = {
  no_recent_reading: "No recent reading",
  no_recent_note: "No recent note",
  no_risk_history: "No risk history answered",
  no_lead_clinician: "No lead clinician",
};

export function aggregateWorklistGaps(
  worklist: WorklistResponse
): WorklistGap[] {
  const counts = new Map<string, number>();
  for (const patient of worklist.results) {
    for (const reason of patient.reasons) {
      counts.set(reason.code, (counts.get(reason.code) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries()).map(([code, count]) => ({
    code,
    label: WORKLIST_REASON_LABELS[code] ?? code,
    count,
  }));
}

const DEVICE_STATUS_META: Record<string, { label: string; tone: ChartTone }> = {
  in_stock: { label: "In stock", tone: "lime" },
  assigned: { label: "Assigned", tone: "main" },
  returned: { label: "Returned", tone: "teal" },
  faulty: { label: "Faulty", tone: "ink" },
  lost: { label: "Lost", tone: "none" },
};

export function aggregateDeviceStatus(devices: Device[]): DistributionSlice[] {
  const counts = new Map<string, number>();
  for (const d of devices)
    counts.set(d.status, (counts.get(d.status) ?? 0) + 1);
  return Array.from(counts.entries()).map(([key, count]) => ({
    key,
    label: DEVICE_STATUS_META[key]?.label ?? key,
    count,
    tone: DEVICE_STATUS_META[key]?.tone ?? "none",
  }));
}

const TIER_META: Record<number, { label: string; tone: ChartTone }> = {
  1: { label: "Assigned clinician", tone: "teal" },
  2: { label: "Clinical team", tone: "main" },
  3: { label: "Hospital administrator", tone: "ink" },
};

const RESOLUTION_META: Record<string, { label: string; tone: ChartTone }> = {
  recovered: { label: "Readings returned to range", tone: "lime" },
  handled: { label: "Handled by a clinician", tone: "main" },
  pregnancy_ended: { label: "Pregnancy ended", tone: "none" },
};

/** Minutes between two timestamps, averaged — null (never 0) when nothing
 *  in the set has actually reached the second timestamp yet. */
function avgMinutesBetween(
  pairs: Array<[string, string | null]>
): number | null {
  const deltas = pairs
    .filter((pair): pair is [string, string] => pair[1] !== null)
    .map(
      ([start, end]) =>
        (new Date(end).getTime() - new Date(start).getTime()) / 60000
    );
  if (deltas.length === 0) return null;
  return Math.round(deltas.reduce((sum, m) => sum + m, 0) / deltas.length);
}

export function aggregateAlertMetrics(
  liveAlerts: Alert[],
  resolvedAlerts: Alert[],
  unacknowledged: number
): AlertMetrics {
  const tierCounts = new Map<number, number>();
  for (const a of liveAlerts)
    tierCounts.set(a.tier, (tierCounts.get(a.tier) ?? 0) + 1);
  const byTier: DistributionSlice[] = Array.from(tierCounts.entries()).map(
    ([tier, count]) => ({
      key: String(tier),
      label: TIER_META[tier]?.label ?? `Tier ${tier}`,
      count,
      tone: TIER_META[tier]?.tone ?? "none",
    })
  );

  const resolutionCounts = new Map<string, number>();
  for (const a of resolvedAlerts) {
    if (!a.resolution) continue;
    resolutionCounts.set(
      a.resolution,
      (resolutionCounts.get(a.resolution) ?? 0) + 1
    );
  }
  const byResolution: DistributionSlice[] = Array.from(
    resolutionCounts.entries()
  ).map(([key, count]) => ({
    key,
    label: RESOLUTION_META[key]?.label ?? key,
    count,
    tone: RESOLUTION_META[key]?.tone ?? "none",
  }));

  return {
    liveCount: liveAlerts.length,
    unacknowledged,
    resolvedCount: resolvedAlerts.length,
    avgMinutesToAcknowledge: avgMinutesBetween(
      [...liveAlerts, ...resolvedAlerts].map((a) => [
        a.raised_at,
        a.acknowledged_at,
      ])
    ),
    avgMinutesToResolve: avgMinutesBetween(
      resolvedAlerts.map((a) => [a.raised_at, a.resolved_at])
    ),
    byTier,
    byResolution,
  };
}

/** The same parts in the shape the shared charts take. */
export const toSlices = (parts: DistributionSlice[]): Slice[] =>
  parts.map(({ key, label, count, tone }) => ({
    key,
    label,
    value: count,
    tone,
  }));
