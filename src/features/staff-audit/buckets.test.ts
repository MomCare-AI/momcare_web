import { describe, expect, it } from "vitest";

import { bucketsFor, timeBars } from "./buckets";

const values = (r: ReturnType<typeof timeBars>) =>
  r.bars.map((b) => [b.key, b.parts[0].value]);

describe("monitoring time over a period", () => {
  const points = [
    { date: "2026-12-14", seconds: 90 },
    { date: "2026-12-16", seconds: 600 },
    { date: "2026-12-21", seconds: 1200 },
  ];

  it("keeps the days nobody worked, at zero", () => {
    const days = timeBars(
      points,
      { start: "2026-12-14T09:00:00Z", end: "2026-12-17T09:00:00Z" },
      "day"
    );
    expect(values(days)).toEqual([
      ["2026-12-14", 1.5],
      ["2026-12-15", 0],
      ["2026-12-16", 10],
      ["2026-12-17", 0],
    ]);
    expect(days.unit).toBe("Minutes");
  });

  it("writes a date under every few days of a long period, and keeps every day's name for hover", () => {
    const month = timeBars(
      points,
      { start: "2026-11-23", end: "2026-12-22" },
      "day"
    );
    expect(month.bars).toHaveLength(30);
    const named = month.bars.filter((b) => b.label !== "");
    expect(named.length).toBeLessThanOrEqual(8);
    expect(month.bars[0].label).not.toBe("");
    expect(month.bars.every((b) => Boolean(b.title))).toBe(true);
  });

  it("gathers days into weeks that start on Monday", () => {
    const weeks = timeBars(
      points,
      { start: "2026-12-15", end: "2026-12-22" },
      "week"
    );
    expect(values(weeks)).toEqual([
      ["2026-12-14", 11.5],
      ["2026-12-21", 20],
    ]);
    expect(weeks.bars[0].title).toBe("14 Dec to 20 Dec");
  });

  it("gathers days into months and turns to hours when there is a lot", () => {
    const months = timeBars(
      [
        { date: "2026-11-30", seconds: 5 * 3600 },
        { date: "2026-12-01", seconds: 3600 },
      ],
      { start: "2026-11-02", end: "2026-12-22" },
      "month"
    );
    expect(months.unit).toBe("Hours");
    expect(values(months)).toEqual([
      ["2026-11-01", 5],
      ["2026-12-01", 1],
    ]);
  });

  it("offers only gatherings that make a readable chart", () => {
    expect(bucketsFor(2)).toEqual(["day"]);
    expect(bucketsFor(30)).toEqual(["day", "week"]);
    expect(bucketsFor(90)).toEqual(["week", "month"]);
    expect(bucketsFor(730)).toEqual(["month"]);
  });
});
