import { describe, expect, it } from "vitest";

import { byDay, contactBars, readingBars } from "./recordCounts";

const at = (y: number, m: number, d: number, h = 10) =>
  new Date(y, m - 1, d, h).toISOString();

describe("notes by day", () => {
  it("keeps the order and starts a new group when the day changes", () => {
    const days = byDay(
      [
        { id: "a", t: at(2026, 12, 20, 18) },
        { id: "b", t: at(2026, 12, 20, 9) },
        { id: "c", t: at(2026, 12, 14) },
      ],
      (x) => x.t
    );
    expect(days.map((d) => d.items.map((x) => x.id))).toEqual([
      ["a", "b"],
      ["c"],
    ]);
    expect(days[0].day).toMatch(/20 Dec 2026/);
  });
});

describe("readings per day or week", () => {
  const today = new Date(2026, 11, 22, 15).getTime();
  const readings = [
    { recorded_at: at(2026, 12, 22, 8) },
    { recorded_at: at(2026, 12, 22, 20) },
    { recorded_at: at(2026, 12, 20) },
    { recorded_at: at(2026, 11, 1) },
  ];

  it("counts a week day by day, ending today", () => {
    const bars = readingBars(readings, 7, today);
    expect(bars).toHaveLength(7);
    expect(bars.map((b) => b.parts[0].value)).toEqual([0, 0, 0, 0, 1, 0, 2]);
  });

  it("counts three months week by week and misses nothing in range", () => {
    const bars = readingBars(readings, 90, today);
    expect(bars).toHaveLength(13);
    expect(bars.reduce((n, b) => n + b.parts[0].value, 0)).toBe(4);
  });
});

describe("contacts per week of a month", () => {
  it("splits time logged from notes only, and stops at the month's end", () => {
    const bars = contactBars(
      [
        { recorded_at: at(2026, 2, 3), session: { id: "s" } },
        { recorded_at: at(2026, 2, 3), session: null },
        { recorded_at: at(2026, 2, 28), session: null },
        { recorded_at: at(2026, 3, 1), session: { id: "x" } },
      ],
      2026,
      2
    );
    expect(bars.map((b) => b.label)).toEqual([
      "1 to 7",
      "8 to 14",
      "15 to 21",
      "22 to 28",
    ]);
    expect(bars[0].parts).toEqual([
      { key: "session", value: 1 },
      { key: "note", value: 1 },
    ]);
    expect(bars[3].parts[1].value).toBe(1);
  });
});
