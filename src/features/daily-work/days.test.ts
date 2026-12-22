import { describe, expect, it } from "vitest";

import { dayBars, ranked, within } from "./days";

const now = new Date(2026, 11, 22, 9, 0).getTime();
const at = (day: number, hour = 8) =>
  new Date(2026, 11, day, hour).toISOString();

describe("counting rows per day", () => {
  const rows = [
    { at: at(22), kind: "a" },
    { at: at(22, 1), kind: "b" },
    { at: at(20, 23), kind: "a" },
    { at: at(2), kind: "a" },
  ];

  it("gives every day a bar, today last, and counts each row once", () => {
    const bars = dayBars(rows, {
      days: 7,
      at: (r) => r.at,
      keys: ["a", "b"],
      keyOf: (r) => r.kind,
      now,
    });
    expect(bars).toHaveLength(7);
    expect(bars.map((b) => b.label)).toEqual([
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
      "Mon",
      "Today",
    ]);
    expect(bars[6].parts.map((p) => p.value)).toEqual([1, 1]);
    expect(bars[4].parts.map((p) => p.value)).toEqual([1, 0]);
    expect(bars[5].parts.map((p) => p.value)).toEqual([0, 0]);
  });

  it("keeps the rows of the chosen range only", () => {
    expect(within(rows, 7, (r) => r.at, now)).toHaveLength(3);
    expect(within(rows, 30, (r) => r.at, now)).toHaveLength(4);
  });

  it("ranks the most frequent first", () => {
    expect(
      ranked(
        rows,
        (r) => r.kind,
        (r) => r.kind.toUpperCase()
      )
    ).toEqual([
      { key: "a", label: "A", value: 3 },
      { key: "b", label: "B", value: 1 },
    ]);
  });
});
