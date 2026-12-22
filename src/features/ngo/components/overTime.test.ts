import { describe, expect, it } from "vitest";

import { barsOverTime, rangeStart, slotsOf } from "./overTime";

// A Tuesday.
const NOW = new Date(2026, 11, 22, 15, 0).getTime();
const iso = (y: number, m: number, d: number, h = 12) =>
  new Date(y, m, d, h).toISOString();

describe("counting over time", () => {
  it("ends every range with today and leaves no gap between bars", () => {
    for (const [range, n] of [
      ["30d", 30],
      ["12w", 12],
      ["12m", 12],
    ] as const) {
      const slots = slotsOf(range, NOW);
      expect(slots).toHaveLength(n);
      expect(slots[n - 1].from).toBeLessThanOrEqual(NOW);
      expect(slots[n - 1].to).toBeGreaterThan(NOW);
      slots.slice(1).forEach((s, i) => expect(s.from).toBe(slots[i].to));
    }
    expect(slotsOf("12w", NOW)[11].label).toBe("21 Dec");
    expect(rangeStart("12m", NOW)).toBe(new Date(2026, 0, 1).getTime());
  });

  it("counts each item once, in its own bar and part", () => {
    const items = [
      { at: iso(2026, 11, 22), kind: "a" as const },
      { at: iso(2026, 11, 21, 0), kind: "b" as const },
      { at: iso(2026, 11, 20, 23), kind: "a" as const },
      { at: iso(2025, 0, 1), kind: "a" as const },
    ];
    const bars = barsOverTime(
      items,
      "12w",
      ["a", "b"],
      (x) => x.at,
      (x) => x.kind,
      NOW
    );
    expect(bars[11].parts).toEqual([
      { key: "a", value: 1 },
      { key: "b", value: 1 },
    ]);
    expect(bars[10].parts[0].value).toBe(1);
    const counted = bars
      .flatMap((b) => b.parts)
      .reduce((n, p) => n + p.value, 0);
    expect(counted).toBe(3);
  });

  it("adds up an amount instead of counting when asked", () => {
    const now = new Date(2026, 11, 22, 10).getTime();
    const at = new Date(2026, 11, 22, 8).toISOString();
    const bars = barsOverTime(
      [
        { at, n: 40 },
        { at, n: 2 },
      ],
      "12m",
      ["n"] as const,
      (x) => x.at,
      () => "n",
      now,
      (x) => x.n
    );
    expect(bars.at(-1)!.parts).toEqual([{ key: "n", value: 42 }]);
  });
});
