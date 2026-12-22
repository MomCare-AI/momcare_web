import { describe, expect, it } from "vitest";

import { EXERCISE, TIMELINE } from "./testing/adherence";
import { doseBars, exerciseBars, scheduleSpan } from "./words";

describe("doseBars", () => {
  it("draws one bar a day, oldest first, split by what became of each dose", () => {
    const bars = doseBars(TIMELINE.days);
    expect(bars.map((b) => b.key)).toEqual(
      [...TIMELINE.days.map((d) => d.date)].sort()
    );
    const missed = bars.find((b) => b.key === "2026-12-07")!;
    expect(missed.parts).toEqual([
      { key: "taken", value: 1 },
      { key: "skipped", value: 0 },
      { key: "missed", value: 1 },
      { key: "pending", value: 0 },
    ]);
    expect(missed.title).toBe("7 Dec 2026");
    // A day without doses still has its place on the axis, at nought.
    const none = bars.find((b) => b.key === "2026-12-06")!;
    expect(none.parts.every((p) => p.value === 0)).toBe(true);
  });
});

describe("exerciseBars", () => {
  it("covers every day of the period and counts what she marked done and not done", () => {
    const bars = exerciseBars(EXERCISE.logs, EXERCISE.from, EXERCISE.to);
    expect(bars).toHaveLength(14);
    expect(bars[0].key).toBe("2026-11-25");
    expect(bars.at(-1)!.key).toBe("2026-12-08");
    expect(bars.find((b) => b.key === "2026-12-07")!.parts).toEqual([
      { key: "done", value: 1 },
      { key: "not", value: 0 },
    ]);
    expect(bars.find((b) => b.key === "2026-12-06")!.parts).toEqual([
      { key: "done", value: 0 },
      { key: "not", value: 1 },
    ]);
  });
});

describe("scheduleSpan", () => {
  it("says from when, and until when if it ends", () => {
    expect(scheduleSpan("2026-12-01", null)).toBe("Every day from 1 Dec 2026");
    expect(scheduleSpan("2026-12-01", "2027-01-05")).toBe(
      "Every day from 1 Dec 2026 to 5 Jan 2027"
    );
  });
});
