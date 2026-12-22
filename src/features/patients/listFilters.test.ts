import { describe, expect, it } from "vitest";

import {
  choicesOf,
  describeRule,
  matchesRule,
  type FilterCondition,
  type FilterField,
} from "./listFilters";
import type { PatientListItem } from "./types";

const NOW = new Date("2026-12-22T09:00:00Z").getTime();

const patient = (more: Partial<PatientListItem>) =>
  ({
    id: "p",
    full_name: "Ayesha Khan",
    gestational_age_display: "31w 2d",
    pregnancy_status: "active",
    risk_latest_level: "high",
    provider_name: "Hina Raza",
    care_manager_name: null,
    nurse_name: null,
    language: null,
    last_reading_at: "2026-12-12T09:00:00Z",
    last_monitoring_contact_at: null,
    monitoring_seconds_this_month: 1500,
    statuses: [{ name: "Anaemia", description: "", color: "" }],
    is_active: true,
    ...more,
  }) as unknown as PatientListItem;

const match = (
  field: FilterField,
  condition: FilterCondition,
  value: string,
  p = patient({})
) => matchesRule(p, { id: "1", field, condition, value }, NOW);

describe("the advanced filters", () => {
  it("finds a patient by the people who look after her", () => {
    expect(match("provider", "is", "Hina Raza")).toBe(true);
    expect(match("provider", "is_not", "Hina Raza")).toBe(false);
    expect(match("care_manager", "is", "Not assigned")).toBe(true);
  });

  it("compares numbers as numbers", () => {
    expect(match("reading_days", "over", "9")).toBe(true);
    expect(match("reading_days", "over", "10")).toBe(false);
    expect(match("weeks", "under", "100")).toBe(true);
    expect(match("care_minutes", "is", "25")).toBe(true);
  });

  it("never counts a missing number as over or under", () => {
    expect(match("call_days", "over", "0")).toBe(false);
    expect(match("call_days", "under", "999")).toBe(false);
  });

  it("matches risk, status and part of a name", () => {
    expect(match("risk_level", "is", "High")).toBe(true);
    expect(match("status_label", "is", "Anaemia")).toBe(true);
    expect(match("full_name", "contains", "khan")).toBe(true);
    expect(match("full_name", "not_contains", "khan")).toBe(false);
  });

  it("offers only the values the list has", () => {
    const list = [patient({}), patient({ provider_name: "Omar Siddiqui" })];
    expect(choicesOf("provider", list)).toEqual(["Hina Raza", "Omar Siddiqui"]);
  });

  it("says a filter in words", () => {
    expect(
      describeRule({ id: "1", field: "weeks", condition: "over", value: "28" })
    ).toBe("Weeks of pregnancy is over 28 weeks");
  });
});
