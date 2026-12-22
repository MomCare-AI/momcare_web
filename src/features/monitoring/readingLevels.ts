import type { EffectiveBound } from "@/features/data-bounds/types";
import {
  VITAL_METRICS,
  vitalValue,
  type RiskAssessment,
  type RiskLevel,
  type VitalMetric,
  type VitalReading,
} from "./types";

/** Everything a reading can carry that a clinician looks at. */
export type VitalKey = VitalMetric | "spo2" | "respiratory_rate";

export interface VitalSpec {
  key: VitalKey;
  label: string;
  unit: string;
  read: (r: VitalReading) => { value: number; second: number | null } | null;
}

const plain = (raw: string | null | undefined): number | null => {
  if (raw === null || raw === undefined || raw === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
};

const alone = (value: number | null) =>
  value === null ? null : { value, second: null };

export const VITALS: VitalSpec[] = [
  ...VITAL_METRICS.slice(0, 5).map(fromMetric),
  {
    key: "spo2",
    label: "Oxygen",
    unit: "%",
    read: (r) => alone(plain(r.spo2)),
  },
  {
    key: "respiratory_rate",
    label: "Breathing",
    unit: "/min",
    read: (r) => alone(plain(r.respiratory_rate)),
  },
  ...VITAL_METRICS.slice(5).map(fromMetric),
];

function fromMetric(m: (typeof VITAL_METRICS)[number]): VitalSpec {
  return {
    key: m.metric,
    label: m.label,
    unit: m.unit,
    read: (r) => {
      const value = vitalValue(r, m.field);
      if (value === null) return null;
      return {
        value,
        second: m.secondaryField ? vitalValue(r, m.secondaryField) : null,
      };
    },
  };
}

export const vitalSpec = (key: VitalKey): VitalSpec =>
  VITALS.find((v) => v.key === key)!;

const asIs = (n: number) => n;
const toF = (c: number) => Math.round((c * 9 * 10) / 5 + 320) / 10;
const toC = (f: number) => Math.round(((f - 32) * 500) / 9) / 100;

const GLUCOSE_CHECK: Record<string, string> = {
  fasting: "glucose_fasting",
  post_meal_1h: "glucose_post_meal_1h",
  post_meal_2h: "glucose_post_meal_2h",
};

interface Check {
  /** The server's name for the check. */
  metric: string;
  of: "value" | "second";
  /** The server checks temperature in Celsius and we show Fahrenheit. */
  shown: (server: number) => number;
  server: (shown: number) => number;
}

/** Which of the server's checks judge this vital on this reading. */
function checksOf(key: VitalKey, reading: VitalReading | null): Check[] {
  const same = { shown: asIs, server: asIs };
  switch (key) {
    case "blood_pressure":
      return [
        { metric: "systolic_bp", of: "value", ...same },
        { metric: "diastolic_bp", of: "second", ...same },
      ];
    case "body_temp_f":
      return [{ metric: "body_temp_c", of: "value", shown: toF, server: toC }];
    case "blood_glucose":
      return [
        {
          metric:
            GLUCOSE_CHECK[reading?.glucose_context ?? ""] ?? "glucose_random",
          of: "value",
          ...same,
        },
      ];
    case "stress_score":
    case "phys_activity_score":
      return []; // The server has no clinical range for these two.
    default:
      return [{ metric: key, of: "value", ...same }];
  }
}

/** One value against the server's own numbers for this patient, the same way
 *  the server judges it: past an urgent line is high, outside the normal range
 *  is medium, inside it is low. */
function judge(bound: EffectiveBound, value: number): RiskLevel {
  const { severe_low, severe_high, normal_min, normal_max } = bound;
  if (severe_low !== null && value < severe_low) return "high";
  if (
    severe_high !== null &&
    (bound.severe_high_operator === ">"
      ? value > severe_high
      : value >= severe_high)
  )
    return "high";
  if (normal_min !== null && value < normal_min) return "medium";
  if (normal_max !== null && value > normal_max) return "medium";
  return "low";
}

const RANK: Record<RiskLevel, number> = { low: 0, medium: 1, high: 2 };
const worst = (levels: RiskLevel[]): RiskLevel | null =>
  levels.reduce<RiskLevel | null>(
    (top, level) => (top === null || RANK[level] > RANK[top] ? level : top),
    null
  );

/**
 * How serious one vital was on one reading: the level the server stored when
 * it scored that reading, or, for a reading it no longer lists, the same
 * comparison against this patient's ranges as the server sends them. Null when
 * there is no range to compare with, which must never be shown as fine.
 */
export function levelOf(
  key: VitalKey,
  reading: VitalReading,
  assessment: RiskAssessment | undefined,
  bounds: EffectiveBound[]
): RiskLevel | null {
  const found = vitalSpec(key).read(reading);
  if (!found) return null;
  const levels: RiskLevel[] = [];
  for (const check of checksOf(key, reading)) {
    const value = check.of === "value" ? found.value : found.second;
    if (value === null) continue;
    const stored = assessment?.safety_net_metrics?.[check.metric];
    const bound = bounds.find((b) => b.metric === check.metric);
    if (stored) levels.push(stored.level);
    else if (bound) levels.push(judge(bound, check.server(value)));
  }
  return worst(levels);
}

/** The lines a chart draws, in the unit the value is shown in. */
export interface VitalRange {
  of: "value" | "second";
  min: number | null;
  max: number | null;
  urgentLow: number | null;
  urgentHigh: number | null;
}

export function rangesOf(
  key: VitalKey,
  reading: VitalReading | null,
  bounds: EffectiveBound[]
): VitalRange[] {
  return checksOf(key, reading).flatMap((check) => {
    const b = bounds.find((x) => x.metric === check.metric);
    if (!b) return [];
    const show = (n: number | null) => (n === null ? null : check.shown(n));
    return [
      {
        of: check.of,
        min: show(b.normal_min),
        max: show(b.normal_max),
        urgentLow: show(b.severe_low),
        urgentHigh: show(b.severe_high),
      },
    ];
  });
}

/** One mark on a chart: a reading, or a whole day of them. */
export interface VitalPoint {
  /** The reading it stands for (the day's last one). */
  id: string;
  at: number;
  value: number;
  second: number | null;
  /** Heart rate at the same moment, for the blood pressure graph. */
  heartRate: number | null;
  level: RiskLevel | null;
  source: string;
  /** How many readings are averaged in it. */
  count: number;
}

/** This vital on every reading that measured it, oldest first. */
export function pointsOf(
  key: VitalKey,
  readings: VitalReading[],
  assessments: Map<string, RiskAssessment>,
  bounds: EffectiveBound[]
): VitalPoint[] {
  const spec = vitalSpec(key);
  return readings
    .flatMap((r) => {
      const found = spec.read(r);
      if (!found) return [];
      return [
        {
          id: r.id,
          at: new Date(r.recorded_at).getTime(),
          value: found.value,
          second: found.second,
          heartRate:
            key === "blood_pressure" ? vitalValue(r, "heart_rate") : null,
          level: levelOf(key, r, assessments.get(r.id), bounds),
          source: r.source_display,
          count: 1,
        },
      ];
    })
    .sort((a, b) => a.at - b.at);
}

const mean = (values: (number | null)[]) => {
  const known = values.filter((v): v is number => v !== null);
  if (known.length === 0) return null;
  return (
    Math.round((known.reduce((sum, v) => sum + v, 0) / known.length) * 10) / 10
  );
};

/** One point per day: the day's average, at the day's most serious level. */
export function byDay(points: VitalPoint[]): VitalPoint[] {
  const days = new Map<string, VitalPoint[]>();
  for (const point of points) {
    const day = new Date(point.at).toDateString();
    days.set(day, [...(days.get(day) ?? []), point]);
  }
  return [...days.values()].map((day) => {
    const last = day[day.length - 1];
    return {
      ...last,
      value: mean(day.map((p) => p.value))!,
      second: mean(day.map((p) => p.second)),
      heartRate: mean(day.map((p) => p.heartRate)),
      level: worst(
        day.map((p) => p.level).filter((l): l is RiskLevel => l !== null)
      ),
      source: [...new Set(day.map((p) => p.source))].join(", "),
      count: day.length,
    };
  });
}

export const LEVEL_WORDS: Record<RiskLevel, string> = {
  high: "High risk",
  medium: "Medium risk",
  low: "Low risk",
};
export const levelWord = (level: RiskLevel | null) =>
  level ? LEVEL_WORDS[level] : "No range set";

/** "158/98" or "99". */
export const shownValue = (p: { value: number; second: number | null }) =>
  p.second === null ? String(p.value) : `${p.value}/${p.second}`;
