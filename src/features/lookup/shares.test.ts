import { describe, expect, it } from "vitest";

import type { Device } from "@/features/monitoring/types";
import type { PatientListItem } from "@/features/patients/types";
import type { StaffMember } from "@/features/staff/hooks/useStaff";

import {
  batteryBars,
  deviceShare,
  placeCounts,
  riskShare,
  roleShare,
  weekBars,
} from "./shares";

const patient = (risk_latest_level: string) =>
  ({ risk_latest_level }) as PatientListItem;
const device = (status: string, status_display: string) =>
  ({ status, status_display }) as Device;
const person = (role_code: string, role_name: string) =>
  ({ role_code, role_name }) as StaffMember;

describe("the lookup's splits", () => {
  it("counts a patient nobody has assessed as not assessed, never as low", () => {
    const share = riskShare([
      patient("high"),
      patient("not_assessed"),
      patient("not_assessed"),
    ]);
    expect(share.map((x) => [x.key, x.value])).toEqual([
      ["high", 1],
      ["medium", 0],
      ["low", 0],
      ["none", 2],
    ]);
  });

  it("names a band's state in the server's words and leaves out the ones nothing is in", () => {
    expect(
      deviceShare([
        device("in_stock", "In stock"),
        device("assigned", "Assigned"),
        device("in_stock", "In stock"),
      ]).map((x) => [x.label, x.value])
    ).toEqual([
      ["Assigned", 1],
      ["In stock", 2],
    ]);
  });

  it("puts the largest role first", () => {
    expect(
      roleShare([
        person("nurse", "Nurse"),
        person("provider", "Provider"),
        person("nurse", "Nurse"),
      ]).map((x) => [x.label, x.value])
    ).toEqual([
      ["Nurse", 2],
      ["Provider", 1],
    ]);
  });

  it("puts each week in one band only, and leaves out women with no current pregnancy", () => {
    const at = (gestational_age_display: string | null) =>
      ({ gestational_age_display }) as PatientListItem;
    expect(
      weekBars([
        at("12w 6d"),
        at("13w"),
        at("36w 2d"),
        at("37w"),
        at(null),
      ]).map((b) => b.parts[0].value)
    ).toEqual([1, 1, 0, 1, 1]);
  });

  it("counts a band that never reported its battery in no bar", () => {
    const at = (battery_pct: number | null) => ({ battery_pct }) as Device;
    const bars = batteryBars([at(0), at(20), at(21), at(100), at(null)]);
    expect(bars.map((b) => b.parts[0].value)).toEqual([2, 1, 0, 0, 1]);
    expect(bars[0].parts[0].key).toBe("low");
  });

  it("counts somebody at two locations at both, and says when none is set", () => {
    const at = (...location_ids: string[]) => ({ location_ids }) as StaffMember;
    const names: Record<string, string> = { a: "Main", b: "Downtown" };
    expect(
      placeCounts([at("a"), at("a", "b"), at()], (id) => names[id] ?? null)
    ).toEqual([
      { key: "a", label: "Main", value: 2 },
      { key: "b", label: "Downtown", value: 1 },
      { key: "none", label: "No location set", value: 1 },
    ]);
  });
});
