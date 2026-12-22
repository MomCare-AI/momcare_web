import { describe, expect, it } from "vitest";

import { longestOpen, stepBars, stepOf, typicalSeconds } from "./charts";
import type { HospitalCase } from "./types";

const at = (over: Partial<HospitalCase>) =>
  ({
    status: "requested",
    severity: "urgent",
    response_times: {
      seconds_to_accept: null,
      seconds_to_dispatch: null,
      seconds_to_arrive: null,
      seconds_to_handover: null,
    },
    ...over,
  }) as HospitalCase;
const accept = (seconds: number | null) =>
  at({
    response_times: {
      seconds_to_accept: seconds,
      seconds_to_dispatch: null,
      seconds_to_arrive: null,
      seconds_to_handover: null,
    },
  });

describe("the emergency charts", () => {
  it("counts the open cases at each step, critical apart", () => {
    const bars = stepBars([
      at({}),
      at({ severity: "critical" }),
      at({ status: "en_route" }),
    ]);
    expect(bars[0].parts).toEqual([
      { key: "urgent", value: 1 },
      { key: "critical", value: 1 },
    ]);
    expect(bars[3].parts[0].value).toBe(1);
  });

  it("puts a case on its step, and one that ended on none", () => {
    expect(stepOf({ status: "requested" })).toBe(1);
    expect(stepOf({ status: "handed_to_hospital" })).toBe(6);
    expect(stepOf({ status: "cancelled" })).toBe(0);
  });

  it("gives the middle time, leaving out cases that never got that far", () => {
    expect(
      typicalSeconds(
        [accept(60), accept(600), accept(240)],
        "seconds_to_accept"
      )
    ).toBe(240);
    expect(typicalSeconds([accept(60), accept(180)], "seconds_to_accept")).toBe(
      120
    );
    expect(typicalSeconds([accept(null)], "seconds_to_accept")).toBeNull();
  });
});

describe("the longest open cases", () => {
  it("lists open cases asked for first, and leaves out the ones that ended", () => {
    const asked = (id: string, status: string, requested_at: string) =>
      ({
        ...at({ status: status as "requested" }),
        id,
        timings: { requested_at },
      }) as HospitalCase;
    const rows = [
      asked("late", "en_route", "2026-12-21T10:00:00Z"),
      asked("first", "requested", "2026-12-21T08:00:00Z"),
      asked("ended", "cancelled", "2026-12-20T08:00:00Z"),
      asked("mid", "dispatched", "2026-12-21T09:00:00Z"),
    ];
    expect(longestOpen(rows, 2).map((c) => c.id)).toEqual(["first", "mid"]);
  });
});
