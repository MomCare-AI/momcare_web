import { describe, expect, it } from "vitest";

import {
  gapWords,
  overTime,
  partial,
  ranked,
  shareOf,
  thinLabels,
  typicalGap,
  dayLabel,
  daysBetween,
} from "./chartData";

const at = (iso: string, kind = "a") => ({ iso, kind });
const count = (rows: ReturnType<typeof at>[], names = ["a", "b"]) =>
  overTime(
    rows,
    (r) => r.iso,
    (r) => r.kind,
    names
  );

describe("counting rows over time", () => {
  it("shows days for a short stretch and keeps the empty ones", () => {
    const { unit, bars } = count([
      at("2026-12-01T12:00:00"),
      at("2026-12-01T13:00:00", "b"),
      at("2026-12-04T12:00:00"),
    ]);
    expect(unit).toBe("day");
    expect(bars.map((b) => b.label)).toEqual([
      "1 Dec",
      "2 Dec",
      "3 Dec",
      "4 Dec",
    ]);
    expect(bars[0].parts).toEqual([
      { key: "a", value: 1 },
      { key: "b", value: 1 },
    ]);
    expect(bars[1].parts.every((p) => p.value === 0)).toBe(true);
  });

  it("shows months for a long one, across a year's end", () => {
    const { unit, bars } = count([
      at("2025-11-30T12:00:00"),
      at("2026-01-02T12:00:00"),
      at("2026-02-20T12:00:00"),
    ]);
    expect(unit).toBe("month");
    expect(bars.map((b) => b.key)).toEqual([
      "2025-11",
      "2025-12",
      "2026-01",
      "2026-02",
    ]);
    expect(bars[0].title).toBe("November 2025");
  });

  it("counts every row once and none without a date", () => {
    const rows = [at("2026-12-01T12:00:00"), at("2026-12-02T12:00:00")];
    const { bars } = overTime(
      [...rows, { iso: "", kind: "a" }],
      (r) => r.iso || null,
      (r) => r.kind,
      ["a"]
    );
    expect(bars.flatMap((b) => b.parts).reduce((n, p) => n + p.value, 0)).toBe(
      2
    );
    expect(count([]).bars).toEqual([]);
  });
});

describe("the other counts", () => {
  it("names a few bars of a crowded axis, always the last", () => {
    const bars = Array.from({ length: 30 }, (_, i) => ({
      key: String(i),
      label: String(i),
      parts: [],
    }));
    const thin = thinLabels(bars);
    expect(thin.filter((b) => b.label).length).toBe(6);
    expect(thin.at(-1)?.label).toBe("29");
    expect(thin[1].title).toBe("1");
  });

  it("splits by name and ranks by size", () => {
    const rows = [{ k: "x" }, { k: "y" }, { k: "y" }, { k: "" }];
    expect(
      shareOf(rows, (r) => r.k, [
        { key: "x", label: "X", tone: "main" },
        { key: "z", label: "Z", tone: "ink" },
      ]).map((x) => x.value)
    ).toEqual([1, 0]);
    expect(ranked(rows, (r) => r.k).map((x) => [x.label, x.value])).toEqual([
      ["y", 2],
      ["x", 1],
    ]);
  });

  it("says when the page holds only part of the list", () => {
    expect(partial(25, 57)).toBe("These 25 of 57");
    expect(partial(5, 5)).toBeUndefined();
    expect(partial(5, undefined)).toBeUndefined();
  });
});

describe("the typical wait", () => {
  const rows = (pairs: [string, string | null][]) =>
    typicalGap(
      pairs,
      (p) => p[0],
      (p) => p[1]
    );

  it("takes the middle one and leaves out what is not finished", () => {
    expect(
      rows([
        ["2026-12-01T00:00:00Z", "2026-12-01T01:00:00Z"],
        ["2026-12-01T00:00:00Z", "2026-12-03T00:00:00Z"],
        ["2026-12-01T00:00:00Z", "2026-12-01T02:00:00Z"],
        ["2026-12-01T00:00:00Z", null],
      ])
    ).toBe(2 * 3_600_000);
    expect(rows([["2026-12-01T00:00:00Z", null]])).toBeNull();
  });

  it("says it in minutes, hours or days", () => {
    expect(gapWords(null)).toBe("—");
    expect(gapWords(10)).toBe("< 1 min");
    expect(gapWords(40 * 60_000)).toBe("40 min");
    expect(gapWords(5 * 3_600_000)).toBe("5 h");
    expect(gapWords(72 * 3_600_000)).toBe("3 days");
  });
});

it("lists every day of a period, and gives up on one too long to draw", () => {
  expect(daysBetween("2026-11-29", "2026-12-02")).toEqual([
    "2026-11-29",
    "2026-11-30",
    "2026-12-01",
    "2026-12-02",
  ]);
  expect(daysBetween("2025-12-02", "2026-12-02")).toBeNull();
  expect(daysBetween("2026-12-02", "2026-12-01")).toBeNull();
  expect(dayLabel("2026-09-08")).toBe("8 Sep");
});
