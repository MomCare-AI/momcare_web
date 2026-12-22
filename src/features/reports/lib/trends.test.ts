import { describe, expect, it } from "vitest";

import type { PatientListItem } from "@/features/patients/types";
import type { StaffMember } from "@/features/staff/hooks/useStaff";

import {
  barTotal,
  enrolmentBars,
  experienceBars,
  monthName,
  newestFirst,
  overTime,
  staffBars,
  staffState,
} from "./trends";

const NOW = new Date(2026, 11, 22);
const patient = (
  created: Date,
  over: Partial<PatientListItem> = {}
): PatientListItem =>
  ({
    id: created.toISOString(),
    created_at: created.toISOString(),
    is_active: true,
    risk_latest_level: "not_assessed",
    ...over,
  }) as PatientListItem;
const member = (over: Partial<StaffMember>): StaffMember =>
  ({
    role_code: "nurse",
    role_name: "Nurse",
    is_active: true,
    is_user_active: true,
    has_activated: true,
    years_of_experience: null,
    ...over,
  }) as StaffMember;

describe("patients enrolled, month by month", () => {
  const patients = [
    patient(new Date(2026, 11, 1), { risk_latest_level: "high" }),
    patient(new Date(2026, 11, 20), { is_active: false }),
    patient(new Date(2026, 9, 31), { risk_latest_level: "low" }),
    patient(new Date(2025, 0, 1)),
  ];

  it("keeps quiet months and leaves out what is older", () => {
    const bars = enrolmentBars(patients, 3, "risk", NOW);
    expect(bars.map((b) => [b.key, barTotal(b)])).toEqual([
      ["2026-10", 1],
      ["2026-11", 0],
      ["2026-12", 2],
    ]);
  });

  it("splits a month by latest risk, with nobody assessed kept apart from low", () => {
    const december = enrolmentBars(patients, 1, "risk", NOW)[0];
    expect(
      Object.fromEntries(december.parts.map((p) => [p.key, p.value]))
    ).toEqual({ high: 1, medium: 0, low: 0, none: 1 });
  });

  it("splits a month by active and inactive", () => {
    const december = enrolmentBars(patients, 1, "status", NOW)[0];
    expect(december.parts.map((p) => p.value)).toEqual([1, 1]);
  });

  it("gives the total, the average and the busiest month", () => {
    const sums = overTime(enrolmentBars(patients, 3, "risk", NOW));
    expect(sums.total).toBe(3);
    expect(sums.average).toBe(1);
    expect(sums.busiest?.key).toBe("2026-12");
    expect(overTime(enrolmentBars([], 3, "risk", NOW)).busiest).toBeNull();
  });

  it("lists the newest first and names a month in full", () => {
    expect(newestFirst(patients)[0].id).toBe(patients[1].id);
    expect(monthName("2026-12")).toBe("December 2026");
    expect(monthName("later")).toBe("later");
  });
});

describe("the care team", () => {
  it("counts everybody once: active, not activated, or inactive", () => {
    expect(staffState(member({}))).toBe("active");
    expect(staffState(member({ has_activated: false }))).toBe("pending");
    expect(staffState(member({ is_user_active: false }))).toBe("inactive");
    expect(staffState(member({ is_active: false, has_activated: false }))).toBe(
      "inactive"
    );
  });

  it("shows every role, and one it has no name for", () => {
    const bars = staffBars([
      member({}),
      member({ role_code: "provider", has_activated: false }),
      member({ role_code: "dietician", role_name: "Dietician" }),
    ]);
    expect(bars.map((b) => [b.label, barTotal(b)])).toEqual([
      ["Doctors", 1],
      ["Nurses", 1],
      ["Care managers", 0],
      ["Administrators", 0],
      ["Dietician", 1],
    ]);
  });

  it("does not guess the experience of somebody with no start date", () => {
    const bars = experienceBars([
      member({ years_of_experience: 0 }),
      member({ years_of_experience: 3 }),
      member({ years_of_experience: 34 }),
      member({}),
    ]);
    expect(bars.map(barTotal)).toEqual([1, 1, 0, 0, 1, 1]);
  });
});
