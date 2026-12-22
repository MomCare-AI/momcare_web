import { describe, expect, it } from "vitest";

import { placeInRange, readShare, valueTicks, waitBars } from "./charts";
import type { LabReviewRow } from "./types";

const NOW = Date.UTC(2026, 11, 22, 12);
const row = (hours: number, over: Partial<LabReviewRow> = {}) =>
  ({
    created_at: new Date(NOW - hours * 3_600_000).toISOString(),
    source: "patient_app",
    extraction_status: "ready",
    ...over,
  }) as LabReviewRow;

describe("the lab queue's charts", () => {
  it("puts each waiting report in one bar, by where it came from", () => {
    const bars = waitBars(
      [row(1), row(4, { source: "staff" }), row(30), row(400)],
      NOW
    );
    expect(bars.map((b) => b.parts.map((p) => p.value))).toEqual([
      [1, 0],
      [0, 1],
      [0, 0],
      [1, 0],
      [1, 0],
    ]);
  });

  it("counts a report no machine has read as one to type by hand", () => {
    expect(
      readShare([
        row(1),
        row(1, { extraction_status: "failed" }),
        row(1, { extraction_status: null }),
        row(1, { extraction_status: "queued" }),
      ]).map((x) => [x.key, x.value])
    ).toEqual([
      ["read", 1],
      ["by_hand", 2],
      ["reading", 1],
    ]);
  });
});

describe("a value against its printed range", () => {
  it("says below, inside or above, the ends of the range being inside", () => {
    expect(placeInRange("9.8", "11.0", "15.0")?.side).toBe("below");
    expect(placeInRange("11", "11.0", "15.0")).toMatchObject({
      side: "inside",
      at: 30,
    });
    expect(placeInRange("15.1", "11.0", "15.0")?.side).toBe("above");
  });

  it("keeps a far value on the line", () => {
    expect(placeInRange("900", "70", "95")?.at).toBe(97);
  });

  it("assumes nothing when the report printed no full range or the value is not a number", () => {
    expect(placeInRange("9.8", null, "15")).toBeNull();
    expect(placeInRange("9.8", "11", "")).toBeNull();
    expect(placeInRange("<5", "11", "15")).toBeNull();
    expect(placeInRange("", "11", "15")).toBeNull();
  });
});

describe("the axis of a test over time", () => {
  it("holds every value between round steps", () => {
    expect(valueTicks([9.6, 11.6])).toEqual([9, 10, 11, 12]);
    expect(valueTicks([88, 212])).toEqual([50, 100, 150, 200, 250]);
  });

  it("still has a scale for a single value", () => {
    const ticks = valueTicks([10.2]);
    expect(ticks[0]).toBeLessThan(10.2);
    expect(ticks.at(-1)).toBeGreaterThan(10.2);
  });
});
