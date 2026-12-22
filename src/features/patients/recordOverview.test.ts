import { describe, expect, it } from "vitest";

import type { VitalReading } from "@/features/monitoring/types";
import { countSince, monthAverages, readingsPerDay } from "./recordOverview";

const NOW = new Date("2026-12-22T12:00:00").getTime();
const ago = (days: number, more: Partial<VitalReading>) =>
  ({
    id: String(days),
    recorded_at: new Date(NOW - days * 86_400_000).toISOString(),
    ...more,
  }) as VitalReading;

describe("the record's month averages", () => {
  const rows = monthAverages(
    [
      ago(1, { systolic_bp: "150", diastolic_bp: "100", heart_rate: "90" }),
      ago(3, { systolic_bp: "140", diastolic_bp: "90" }),
      ago(40, { systolic_bp: "130", diastolic_bp: "80" }),
    ],
    NOW
  );

  it("averages the last 30 days and compares them with the 30 before", () => {
    const bp = rows.find((r) => r.key === "blood_pressure")!;
    expect([bp.value, bp.second, bp.count, bp.change]).toEqual([
      145, 95, 2, 15,
    ]);
  });

  it("has no change to show when nothing was measured before", () => {
    expect(rows.find((r) => r.key === "heart_rate")!.change).toBeNull();
  });

  it("leaves out a vital nobody measured, never shows it as zero", () => {
    expect(rows.map((r) => r.key)).toEqual(["blood_pressure", "heart_rate"]);
  });
});

describe("readings a day", () => {
  it("counts each day, today last, with empty days at zero", () => {
    const days = readingsPerDay([ago(0, {}), ago(0, {}), ago(2, {})], 4, NOW);
    expect(days.map((d) => d.count)).toEqual([0, 1, 0, 2]);
    expect(countSince([ago(0, {}), ago(2, {})], NOW - 86_400_000)).toBe(1);
  });
});
