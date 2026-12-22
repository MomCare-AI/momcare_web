import { describe, expect, it } from "vitest";

import {
  attendanceBars,
  attendanceTotals,
  comingCamps,
  heldCamps,
  unrecordedCamps,
} from "./campNumbers";
import type { Camp } from "./types";

const NOW = new Date("2026-12-22T12:00:00Z").getTime();
const camp = (id: string, day: string, over: Partial<Camp>): Camp =>
  ({
    id,
    title: `Camp ${id}`,
    starts_at: `${day}T09:00:00Z`,
    ends_at: `${day}T15:00:00Z`,
    expected_attendance: 50,
    actual_attendance: null,
    status: "scheduled",
    ...over,
  }) as Camp;

const CAMPS = [
  camp("late", "2027-01-20", {}),
  camp("next", "2026-12-28", {}),
  camp("over", "2026-12-10", {}),
  camp("full", "2026-11-20", { status: "completed", actual_attendance: 60 }),
  camp("thin", "2026-10-20", { status: "completed", actual_attendance: 30 }),
  camp("off", "2026-12-30", { status: "cancelled" }),
];

describe("counting camps", () => {
  it("puts the next camp first and keeps past or cancelled ones out", () => {
    expect(comingCamps(CAMPS, NOW).map((c) => c.id)).toEqual(["next", "late"]);
    expect(unrecordedCamps(CAMPS, NOW).map((c) => c.id)).toEqual(["over"]);
  });

  it("shows who came, and either the people missing or the people over", () => {
    const held = heldCamps(CAMPS);
    expect(held.map((c) => c.id)).toEqual(["thin", "full"]);
    const [thin, full] = attendanceBars(held).map((b) =>
      b.parts.map((p) => p.value)
    );
    expect(thin).toEqual([30, 0, 20]);
    expect(full).toEqual([50, 10, 0]);
    expect(attendanceTotals(held)).toEqual({
      came: 90,
      expected: 100,
      percent: 90,
    });
    expect(attendanceTotals([]).percent).toBeNull();
  });
});
