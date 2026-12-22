import { describe, expect, it } from "vitest";

import { WEIGHT, WEIGHT_MISSING } from "./testing/visits";
import { along, countsInOrder, gainChart, weekNow } from "./plan";

describe("weekNow and along", () => {
  it("places her week on the 40 weeks, and nowhere without a due date", () => {
    expect(weekNow({ weeks: 28, days: 0 })).toBe(28);
    expect(weekNow({ weeks: 31, days: 5 })).toBeCloseTo(31.714, 2);
    expect(weekNow({ weeks: null, days: null })).toBeNull();
    expect(along(20)).toBe(50);
    expect(along(43)).toBe(100);
    expect(along(-1)).toBe(0);
  });
});

describe("countsInOrder", () => {
  it("lists what needs doing first and leaves out the states with none", () => {
    expect(
      countsInOrder({ done: 1, missed: 2, overdue: 0, due: 1, upcoming: 4 })
    ).toEqual([
      { status: "missed", count: 2 },
      { status: "due", count: 1 },
      { status: "done", count: 1 },
      { status: "upcoming", count: 4 },
    ]);
  });
});

describe("gainChart", () => {
  it("runs from before the first weight to the end of the pregnancy, and up to the most expected by the birth", () => {
    const chart = gainChart(WEIGHT)!;
    expect(chart.points.map((p) => p.week)).toEqual([16, 28 + 3 / 7]);
    expect(chart.first).toBe(12);
    expect(chart.last).toBe(40);
    expect(chart.weeks).toEqual([12, 16, 20, 24, 28, 32, 36, 40]);
    expect(chart.birth).toEqual({ min: 11.5, max: 16 });
    expect(chart.ticks[0]).toBe(0);
    expect(chart.ticks.at(-1)).toBeGreaterThanOrEqual(16);
  });

  it("draws nothing from fewer than two weights it can place", () => {
    expect(gainChart(WEIGHT_MISSING)).toBeNull();
    expect(gainChart({ ...WEIGHT, points: [WEIGHT.points[0]] })).toBeNull();
  });
});
