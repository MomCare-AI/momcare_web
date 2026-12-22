import { describe, expect, it } from "vitest";

import { fleetBars, roleBars } from "./numbers";
import type { Ambulance, CrewMember } from "./types";

const van = (vehicle_type: string, status: string, district: string | null) =>
  ({ vehicle_type, status, base_area: { district } }) as Ambulance;

const person = (role: string, ambulance_id: string | null) =>
  ({ role, ambulance_id }) as CrewMember;

const parts = (bars: ReturnType<typeof roleBars>, key: string) =>
  bars.find((b) => b.key === key)!.parts.map((p) => p.value);

describe("fleet charts", () => {
  const fleet = [
    van("bls", "available", "Attock"),
    van("bls", "busy", "Attock"),
    van("als", "off", null),
  ];

  it("splits every kind of vehicle by status", () => {
    const bars = fleetBars(fleet, "type");
    expect(parts(bars, "bls")).toEqual([1, 1, 0]);
    expect(parts(bars, "als")).toEqual([0, 0, 1]);
  });

  it("puts the base with most ambulances first and names a missing one", () => {
    expect(fleetBars(fleet, "base").map((b) => b.label)).toEqual([
      "Attock",
      "No base given",
    ]);
  });

  it("tells crew on an ambulance from crew without one", () => {
    const bars = roleBars([person("driver", "a1"), person("driver", null)]);
    expect(parts(bars, "driver")).toEqual([1, 1]);
    expect(parts(bars, "nurse")).toEqual([0, 0]);
  });
});
