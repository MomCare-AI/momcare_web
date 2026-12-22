import { describe, expect, it } from "vitest";

import { GROUP_OF, groupReminders } from "./groups";
import { ASPIRIN, GDM, IFA, PNC, TD } from "./testing/reminders";
import type { ReminderState } from "./types";

describe("groupReminders", () => {
  it("puts what needs acting on first and keeps the server's order inside a group", () => {
    const groups = groupReminders([GDM, ASPIRIN, TD, IFA, PNC]);
    expect(groups.map((g) => [g.key, g.items.map((r) => r.code)])).toEqual([
      ["act", ["aspirin_review", "ifa_counselling"]],
      ["due", ["gdm_screen"]],
      ["later", ["pnc_contact_due"]],
      ["closed", ["td_vaccination"]],
    ]);
  });

  it("keeps every group, even when nothing is in it", () => {
    expect(groupReminders([]).map((g) => g.items.length)).toEqual([0, 0, 0, 0]);
  });

  it("places every state the server can send", () => {
    const states: ReminderState[] = [
      "not_yet",
      "due",
      "overdue",
      "missed",
      "deferred",
      "done",
      "next_dose_scheduled",
      "not_indicated",
      "declined",
      "not_applicable",
      "unknown",
    ];
    for (const state of states) expect(GROUP_OF[state]).toBeTruthy();
  });
});
