import { describe, expect, it } from "vitest";
import { Bell, Siren } from "lucide-react";

import type { NgoNotification } from "./api";
import { byDay, iconOf, pageOf } from "./look";

const notice = (created_at: string, target: NgoNotification["target"] = null) =>
  ({ id: created_at, created_at, target }) as NgoNotification;

describe("notices", () => {
  it("groups by the viewer's calendar day, keeping the order sent", () => {
    const days = byDay([
      notice(new Date(2026, 11, 22, 18).toISOString()),
      notice(new Date(2026, 11, 22, 1).toISOString()),
      notice(new Date(2026, 11, 21, 23).toISOString()),
    ]);
    expect(days.map((d) => d.notices.length)).toEqual([2, 1]);
  });

  it("points only to pages that exist, and draws an icon for any type", () => {
    expect(pageOf(notice("x", { kind: "emergency", id: "e1" }))).toBe(
      "/ngo/emergencies"
    );
    expect(pageOf(notice("x", { kind: "invoice", id: "i1" }))).toBeNull();
    expect(iconOf("emergency_requested")).toBe(Siren);
    expect(iconOf("something_new")).toBe(Bell);
  });
});
