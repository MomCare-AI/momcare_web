import { niceTicks } from "@/features/monitoring/components/ReadingsChart";

import type { ContactStatus, WeightGain, WeightPoint } from "./types";

/** A pregnancy is drawn as these 40 weeks; a later week sits at the end. */
export const TERM_WEEKS = 40;

/** Her week of pregnancy as a decimal (31w 5d is 31.71), or null without a due date. */
export function weekNow(
  ga: { weeks: number | null; days: number | null } | null | undefined
): number | null {
  if (!ga || ga.weeks === null) return null;
  return ga.weeks + (ga.days ?? 0) / 7;
}

/** Where a week sits along the 40 weeks, from 0 to 100. */
export const along = (week: number) =>
  Math.max(0, Math.min(100, (week / TERM_WEEKS) * 100));

/** The order the plan's counts are read in: what needs doing first. */
export const COUNT_ORDER: ContactStatus[] = [
  "missed",
  "overdue",
  "due",
  "done",
  "upcoming",
  "not_applicable",
  "unknown",
];

/** The plan's counts that are above nought, in that order. */
export function countsInOrder(
  counts: Record<string, number>
): { status: ContactStatus; count: number }[] {
  return COUNT_ORDER.filter((status) => (counts[status] ?? 0) > 0).map(
    (status) => ({ status, count: counts[status] })
  );
}

const weeksOf = (p: WeightPoint) =>
  (p.gestational_age_weeks ?? 0) + (p.gestational_age_days ?? 0) / 7;

export interface GainPoint {
  id: string;
  week: number;
  gain: number;
  min: number | null;
  max: number | null;
  status: WeightPoint["status"];
}

/**
 * The weights that can go on the chart (a gain and a week are both known),
 * and the axes they need: weeks from a little before the first weight to the
 * end of the pregnancy, kilograms from nought (or lower, after a loss) to the
 * most that is expected by the birth. Null when there are fewer than two.
 */
export function gainChart(w: Pick<WeightGain, "points" | "recommendation">) {
  const points: GainPoint[] = w.points
    .filter((p) => p.gain_kg !== null && p.gestational_age_weeks !== null)
    .map((p) => ({
      id: p.visit_id,
      week: weeksOf(p),
      gain: Number(p.gain_kg),
      min: p.expected_min_kg === null ? null : Number(p.expected_min_kg),
      max: p.expected_max_kg === null ? null : Number(p.expected_max_kg),
      status: p.status,
    }))
    .sort((a, b) => a.week - b.week);
  if (points.length < 2) return null;

  const total = w.recommendation?.total_gain_kg;
  const birth =
    total && total.min !== null && total.max !== null
      ? { min: Number(total.min), max: Number(total.max) }
      : null;
  const first = Math.max(0, Math.floor(points[0].week / 4) * 4 - 4);
  const last = Math.max(TERM_WEEKS, Math.ceil(points[points.length - 1].week));
  const values = points.flatMap((p) =>
    [p.gain, p.min, p.max].filter((v): v is number => v !== null)
  );
  if (birth) values.push(birth.min, birth.max);
  const ticks = niceTicks(Math.min(0, ...values), Math.max(...values), 4);
  const weeks: number[] = [];
  for (let wk = first; wk <= last; wk += 4) weeks.push(wk);
  return { points, birth, first, last, ticks, weeks };
}
