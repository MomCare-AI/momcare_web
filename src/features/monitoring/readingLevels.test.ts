import { describe, expect, it } from "vitest";

import type { EffectiveBound } from "@/features/data-bounds/types";
import {
  byDay,
  levelOf,
  pointsOf,
  rangesOf,
  vitalSpec,
  VITALS,
} from "./readingLevels";
import type { RiskAssessment, VitalReading } from "./types";

const bound = (metric: string, more: Partial<EffectiveBound>) =>
  ({
    metric,
    normal_min: null,
    normal_max: null,
    severe_low: null,
    severe_high: null,
    severe_high_operator: ">=",
    ...more,
  }) as EffectiveBound;

const BOUNDS = [
  bound("systolic_bp", { normal_min: 100, normal_max: 139, severe_high: 160 }),
  bound("diastolic_bp", { normal_min: 57, normal_max: 89, severe_high: 110 }),
  bound("body_temp_c", { normal_min: 36, normal_max: 37.99, severe_high: 39 }),
  bound("glucose_fasting", { normal_min: 70, normal_max: 91 }),
  bound("glucose_random", { normal_min: 70, normal_max: 139 }),
  bound("heart_rate", {
    normal_min: 50,
    normal_max: 100,
    severe_high: 120,
    severe_high_operator: ">",
  }),
];

const reading = (more: Partial<VitalReading>) =>
  ({
    id: "r1",
    recorded_at: "2026-12-20T09:00:00Z",
    source_display: "Manual",
    systolic_bp: null,
    diastolic_bp: null,
    heart_rate: null,
    body_temp_f: null,
    hemoglobin: null,
    blood_glucose: null,
    stress_score: null,
    phys_activity_score: null,
    ...more,
  }) as unknown as VitalReading;

describe("how serious a reading is", () => {
  it("takes the more serious half of a blood pressure", () => {
    const r = reading({ systolic_bp: "138", diastolic_bp: "112" });
    expect(levelOf("blood_pressure", r, undefined, BOUNDS)).toBe("high");
  });

  it("follows the server's own line at an urgent value", () => {
    const at = (systolic: string) =>
      levelOf(
        "blood_pressure",
        reading({ systolic_bp: systolic, diastolic_bp: "80" }),
        undefined,
        BOUNDS
      );
    expect([at("139"), at("140"), at("160")]).toEqual([
      "low",
      "medium",
      "high",
    ]);
    const rate = (n: string) =>
      levelOf("heart_rate", reading({ heart_rate: n }), undefined, BOUNDS);
    expect([rate("120"), rate("121")]).toEqual(["medium", "high"]);
  });

  it("prefers what the server stored when it scored the reading", () => {
    const stored = {
      safety_net_metrics: { heart_rate: { level: "high" } },
    } as unknown as RiskAssessment;
    expect(
      levelOf("heart_rate", reading({ heart_rate: "80" }), stored, BOUNDS)
    ).toBe("high");
  });

  it("judges glucose by when it was taken", () => {
    const at = (glucose_context: string) =>
      levelOf(
        "blood_glucose",
        reading({ blood_glucose: "110", glucose_context }),
        undefined,
        BOUNDS
      );
    expect(at("fasting")).toBe("medium");
    expect(at("random")).toBe("low");
  });

  it("says nothing about a vital with no range, never that it is fine", () => {
    const r = reading({ stress_score: "9", hemoglobin: "6" });
    expect(levelOf("stress_score", r, undefined, BOUNDS)).toBeNull();
    expect(levelOf("hemoglobin", r, undefined, [])).toBeNull();
  });

  it("turns the temperature range into the unit on the screen", () => {
    const [range] = rangesOf("body_temp_f", null, BOUNDS);
    expect([range.min, range.max]).toEqual([96.8, 100.4]);
    const r = reading({ body_temp_f: "101.5" });
    expect(levelOf("body_temp_f", r, undefined, BOUNDS)).toBe("medium");
  });
});

describe("the points on a chart", () => {
  const READINGS = [
    reading({ id: "c", heart_rate: "130", recorded_at: "2026-12-21T12:00:00" }),
    reading({ id: "b", heart_rate: "90", recorded_at: "2026-12-21T09:00:00" }),
    reading({ id: "x", recorded_at: "2026-12-20T10:00:00" }),
    reading({ id: "a", heart_rate: "80", recorded_at: "2026-12-20T09:00:00" }),
  ];
  const points = pointsOf("heart_rate", READINGS, new Map(), BOUNDS);

  it("runs oldest first and leaves out readings that did not measure it", () => {
    expect(points.map((p) => p.id)).toEqual(["a", "b", "c"]);
  });

  it("keeps a day's most serious level when it averages the day", () => {
    const days = byDay(points);
    expect(days.map((d) => [d.value, d.count, d.level])).toEqual([
      [80, 1, "low"],
      [110, 2, "high"],
    ]);
  });

  it("reads every vital, oxygen and breathing included", () => {
    expect(VITALS).toHaveLength(9);
    expect(vitalSpec("spo2").read(reading({ spo2: "97" }))?.value).toBe(97);
  });
});
