import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  ALL_PATIENT_TABS,
  PATIENT_TAB_GROUPS,
  groupOf,
  isPatientTab,
  tabFromAddress,
  visibleGroups,
  visiblePages,
} from "./patientTabGroups";

describe("the patient record's tab groups", () => {
  it("puts every page in exactly one group", () => {
    const all = PATIENT_TAB_GROUPS.flatMap((g) => g.pages.map((p) => p.id));
    expect(all).toHaveLength(23);
    expect(new Set(all).size).toBe(all.length);
    for (const id of ALL_PATIENT_TABS) {
      expect(
        PATIENT_TAB_GROUPS.filter((g) => g.pages.some((p) => p.id === id))
      ).toHaveLength(1);
    }
  });

  it("has the same pages the record renders, none missing and none extra", () => {
    // The page renders a panel for each `tab === "..."`; a page that is in this
    // list without a panel (or the reverse) would be an empty tab or an unreachable one.
    const source = readFileSync(join(__dirname, "page.tsx"), "utf8");
    const rendered = [...source.matchAll(/\{tab === "([a-z]+)"/g)].map(
      (m) => m[1]
    );
    expect([...new Set(rendered)].sort()).toEqual([...ALL_PATIENT_TABS].sort());
  });

  it("is six groups, none with more than six pages", () => {
    expect(PATIENT_TAB_GROUPS).toHaveLength(6);
    for (const group of PATIENT_TAB_GROUPS) {
      expect(group.pages.length).toBeLessThanOrEqual(6);
    }
  });

  it("finds a page's group, and knows an address that is not a page", () => {
    expect(groupOf("labs").id).toBe("records");
    expect(groupOf("medicines").id).toBe("pregnancy-care");
    expect(groupOf("overview").id).toBe("overview");
    expect(groupOf("messages").id).toBe("coordination");
    expect(isPatientTab("careplan")).toBe(true);
    expect(isPatientTab("nope")).toBe(false);
    expect(isPatientTab(null)).toBe(false);
  });

  it("hides mood screening from anyone who is not a clinician", () => {
    const birth = PATIENT_TAB_GROUPS.find((g) => g.id === "birth")!;
    expect(
      visiblePages(birth, { isClinician: true }).map((p) => p.id)
    ).toContain("mood");
    expect(
      visiblePages(birth, { isClinician: false }).map((p) => p.id)
    ).toEqual(["postnatal", "companion"]);
    expect(visibleGroups({ isClinician: false })).toHaveLength(6);
  });

  it("keeps the old ?tab= values: every old tab id is still a page", () => {
    // These are the ids notifications, lists and bookmarks may carry.
    for (const id of [
      "overview",
      "readings",
      "risk",
      "pregnancy",
      "visits",
      "reminders",
      "postnatal",
      "mood",
      "printouts",
      "careplan",
      "notes",
      "devices",
      "documents",
      "consents",
      "labs",
      "appointments",
      "symptoms",
      "medicines",
      "nutrition",
      "companion",
      "instructions",
      "history",
    ]) {
      expect(isPatientTab(id), id).toBe(true);
      expect(tabFromAddress(id), id).toBe(id);
    }
    // Readings and Risk are separate pages again: neither address opens the
    // other, and an unknown or missing one opens the overview.
    expect(tabFromAddress("risk")).toBe("risk");
    expect(tabFromAddress("readings")).toBe("readings");
    expect(tabFromAddress("nope")).toBe("overview");
    expect(tabFromAddress(null)).toBe("overview");
  });

  it("lives beside a page.tsx that exists", () => {
    expect(readdirSync(__dirname)).toContain("page.tsx");
  });
});
