import { describe, expect, it } from "vitest";

import { kindOf, typeShare } from "./kinds";
import type { StaffNotification } from "./types";

const note = (notification_type: string, kind?: string) =>
  ({
    notification_type,
    notification_type_display: notification_type.toUpperCase(),
    target: kind ? { kind, id: "x" } : null,
  }) as StaffNotification;

describe("notification kinds", () => {
  it("draws an alert in the clinical colour and anything unknown quietly", () => {
    expect(kindOf(note("a", "alert")).tone).toBe("high");
    expect(kindOf(note("a", "something_new")).tone).toBe("soft");
    expect(kindOf(note("a")).tone).toBe("soft");
  });

  it("counts by type in the server's words, the most frequent first", () => {
    expect(
      typeShare([note("lab"), note("alert"), note("alert")]).map((x) => [
        x.label,
        x.value,
      ])
    ).toEqual([
      ["ALERT", 2],
      ["LAB", 1],
    ]);
  });
});
