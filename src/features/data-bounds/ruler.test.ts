import { describe, expect, it } from "vitest";

import { zonesOf } from "./ruler";

const kinds = (b: Parameters<typeof zonesOf>[0]) =>
  zonesOf(b).map((z) => z.kind);

describe("a measure's ruler", () => {
  it("shows urgent, outside and normal in order when both sides are checked", () => {
    const zones = zonesOf({
      min: 100,
      max: 139,
      urgentBelow: 90,
      urgentFrom: 160,
    });
    expect(zones.map((z) => z.kind)).toEqual([
      "urgent",
      "outside",
      "normal",
      "outside",
      "urgent",
    ]);
    expect(zones[0].from).toBe(0);
    expect(zones[zones.length - 1].to).toBe(100);
    zones.slice(1).forEach((z, i) => expect(z.from).toBe(zones[i].to));
  });

  it("draws no zone on a side nobody checks", () => {
    // Oxygen: normal from 95, urgent below 95, no upper line.
    expect(
      kinds({ min: 95, max: null, urgentBelow: 95, urgentFrom: null })
    ).toEqual(["urgent", "normal"]);
    // Diastolic: no lower urgent line.
    expect(
      kinds({ min: 57, max: 89, urgentBelow: null, urgentFrom: 110 })
    ).toEqual(["outside", "normal", "outside", "urgent"]);
  });

  it("draws nothing when there is no line at all", () => {
    expect(
      zonesOf({ min: null, max: null, urgentBelow: null, urgentFrom: null })
    ).toEqual([]);
  });
});
