import { describe, expect, it } from "vitest";

import type { Device } from "@/features/monitoring/types";

import { bandBars, bandBucket, statusSlices, wornFigures } from "./bandCharts";
import { FAULTY, IN_STOCK, WORN } from "./testing/devices";

const NOW = Date.parse("2026-12-22T12:00:00Z");
const ago = (hours: number) => new Date(NOW - hours * 3_600_000).toISOString();
const worn = (over: Partial<Device>): Device => ({ ...WORN, ...over });
const counts = (bars: { key: string; parts: { value: number }[] }[]) =>
  Object.fromEntries(bars.map((b) => [b.key, b.parts[0].value]));

describe("bands on patients, counted for the chart", () => {
  it("keeps a band with no battery report apart from an empty one", () => {
    const { bars } = bandBars(
      [
        worn({ battery_pct: 0 }),
        worn({ battery_pct: 19 }),
        worn({ battery_pct: 20 }),
        worn({ battery_pct: 100 }),
        worn({ battery_pct: null }),
        worn({}),
      ],
      "battery"
    );
    expect(counts(bars)).toEqual({ b0: 2, b1: 1, b2: 0, b3: 0, b4: 1, b5: 2 });
  });

  it("counts every band once by the age of its last data", () => {
    const list = [1, 12, 23, 24, 95, 96, 191, 192, 900].map((h) =>
      worn({ last_data_at: ago(h) })
    );
    const { bars } = bandBars(
      [...list, worn({ last_data_at: null })],
      "data",
      NOW
    );
    expect(counts(bars)).toEqual({ d0: 1, d1: 2, d2: 2, d3: 2, d4: 2, d5: 1 });
  });

  it("calls a connection nobody reported unknown", () => {
    const { bars } = bandBars(
      [
        worn({ connection_status: "connected" }),
        worn({ connection_status: "disconnected" }),
        worn({ connection_status: undefined }),
      ],
      "connection"
    );
    expect(counts(bars)).toEqual({ c0: 1, c1: 1, c2: 1 });
  });

  it("picks the same bands a bar counted", () => {
    const low = worn({ battery_pct: 7 });
    expect(bandBucket("b0")!.holds(low)).toBe(true);
    expect(bandBucket("b5")!.holds(low)).toBe(false);
    expect(bandBucket("nothing")).toBeNull();
  });

  it("lists every status, with 0 where there is none", () => {
    expect(
      statusSlices([IN_STOCK, WORN, FAULTY]).map((x) => [x.key, x.value])
    ).toEqual([
      ["assigned", 1],
      ["in_stock", 1],
      ["returned", 0],
      ["faulty", 1],
      ["lost", 0],
    ]);
  });

  it("gives the numbers above the chart", () => {
    expect(
      wornFigures([
        worn({ battery_pct: 7, last_data_at: new Date().toISOString() }),
        worn({ battery_pct: 80, last_data_at: "2026-01-01T00:00:00Z" }),
        worn({}),
      ])
    ).toEqual({ sending: 1, lowBattery: 1, noReport: 1 });
  });
});
