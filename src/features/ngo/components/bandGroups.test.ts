import { describe, expect, it } from "vitest";

import type { NgoBand } from "../types";
import {
  bandChart,
  bandTrouble,
  isPicked,
  levelOf,
  pickWords,
} from "./bandGroups";

const band = (over: Partial<NgoBand>): NgoBand => ({
  id: "b",
  serial: "MCB-0001",
  batch: "2026-A",
  status: "in_stock",
  batteryPercent: null,
  lastSyncAt: null,
  holderName: null,
  hospitalName: null,
  events: [],
  ...over,
});

const BANDS = [
  band({ id: "1" }),
  band({ id: "2", status: "deployed", batteryPercent: 82 }),
  band({ id: "3", status: "low_battery", batteryPercent: 14 }),
  band({ id: "4", batch: "2026-B", status: "retired" }),
];

const sum = (view: Parameters<typeof bandChart>[1]) =>
  bandChart(BANDS, view)
    .bars.flatMap((b) => b.parts)
    .reduce((n, p) => n + p.value, 0);

describe("counting the bands", () => {
  it("counts every band once by status and by batch", () => {
    expect(sum("status")).toBe(4);
    expect(sum("batch")).toBe(4);
    expect(bandChart(BANDS, "batch").bars.map((b) => b.key)).toEqual([
      "2026-A",
      "2026-B",
    ]);
  });

  it("leaves a band that never sent its battery out of that count", () => {
    expect(sum("battery")).toBe(2);
    expect(levelOf(null)).toBeNull();
    expect(levelOf(20)).toBe("20");
    expect(levelOf(19)).toBe("0");
  });

  it("filters the list by the chosen bar and says which one", () => {
    const pick = { view: "battery", key: "0" } as const;
    expect(BANDS.filter((b) => isPicked(b, pick)).map((b) => b.id)).toEqual([
      "3",
    ]);
    expect(pickWords(pick)).toBe("Battery under 20%");
    expect(BANDS.every((b) => isPicked(b, null))).toBe(true);
  });

  it("says why a band needs a look, and nothing for one that is fine", () => {
    expect(bandTrouble(BANDS[1])).toBeNull();
    expect(bandTrouble(BANDS[2])).toBe("Battery at 14%");
    expect(bandTrouble(band({ status: "offline" }))).toBe("Has never synced");
  });
});
