/**
 * Shapes for the Reports section — all derived client-side from data the
 * existing endpoints already return in bulk (patients, staff, devices,
 * alerts). Nothing here is fetched from a dedicated reports endpoint,
 * because none exists — see docs/conventions.md's rule against inventing a
 * backend contract from the frontend side.
 */

import type { ChartTone } from "@/shared/ui/charts";

/** One part of a whole: what it is, how many, and which colour it is drawn in. */
export interface DistributionSlice {
  key: string;
  label: string;
  count: number;
  tone: ChartTone;
}

export interface WorklistGap {
  code: string;
  label: string;
  count: number;
}

export interface AlertMetrics {
  liveCount: number;
  unacknowledged: number;
  resolvedCount: number;
  /** Minutes. Null when there's nothing resolved/acknowledged yet to average —
   *  an absent number, never a fabricated zero. */
  avgMinutesToAcknowledge: number | null;
  avgMinutesToResolve: number | null;
  byTier: DistributionSlice[];
  byResolution: DistributionSlice[];
}

/** The Overview page's risk donut — same shape the now-dead
 *  `/api/dashboard/summary/` endpoint used to return, computed client-side
 *  from the bulk patient list instead (see aggregateRiskLevels). */
export interface RiskDistribution {
  high: number;
  medium: number;
  low: number;
  /** Enrolled, but no assessment has ever been written for this pregnancy —
   *  kept apart from "low": a patient nobody has measured is not a patient
   *  who is well. */
  not_assessed: number;
  total: number;
  needing_attention: number;
}
