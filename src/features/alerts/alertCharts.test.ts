import { describe, expect, it } from "vitest";

import {
  alertBars,
  barOf,
  hoursOpen,
  levelCounts,
  longestWaiting,
  pastDeadline,
  pickAlerts,
} from "./alertCharts";
import { splitReason, type Alert } from "./types";

const NOW = new Date("2026-12-22T12:00:00Z").getTime();
const alert = (over: Partial<Alert>): Alert =>
  ({
    id: "a1",
    level: "high",
    status: "open",
    tier: 1,
    tier_label: "Assigned clinician",
    raised_at: "2026-12-22T11:30:00Z",
    next_escalation_at: null,
    resolved_at: null,
    provider_name: "Dr Hina Raza",
    ...over,
  }) as Alert;

const ROWS = [
  alert({}),
  alert({ id: "a2", level: "medium", raised_at: "2026-12-21T06:00:00Z" }),
  alert({
    id: "a3",
    tier: 3,
    tier_label: "Hospital administrator",
    raised_at: "2026-09-07T06:00:00Z",
    provider_name: "",
  }),
];
const value = (bars: ReturnType<typeof alertBars>, key: string) =>
  bars.find((b) => b.key === key)?.parts.reduce((n, p) => n + p.value, 0);

describe("the alert charts", () => {
  it("puts each alert in the bar for how long it has waited", () => {
    expect(ROWS.map((a) => barOf(a, "age", NOW))).toEqual(["h1", "d3", "old"]);
    const bars = alertBars(ROWS, "age", NOW);
    expect(bars.map((b) => b.key)).toEqual([
      "h1",
      "h6",
      "h24",
      "d3",
      "d7",
      "w4",
      "old",
    ]);
    expect(value(bars, "h1")).toBe(1);
    expect(value(bars, "h6")).toBe(0);
  });

  it("measures a closed alert from raised to closed, not to now", () => {
    expect(
      hoursOpen(
        alert({
          raised_at: "2026-09-07T06:00:00Z",
          resolved_at: "2026-09-07T09:00:00Z",
        }),
        NOW
      )
    ).toBe(3);
  });

  it("counts by step and by clinician, and says when nobody is assigned", () => {
    expect(alertBars(ROWS, "step", NOW).map((b) => value([b], b.key))).toEqual([
      2, 0, 1,
    ]);
    const people = alertBars(ROWS, "clinician", NOW);
    expect(people.map((b) => b.title)).toEqual([
      "Dr Hina Raza",
      "Nobody assigned",
    ]);
  });

  it("counts levels, worst first, and narrows the list by level and bar together", () => {
    expect(levelCounts(ROWS)).toEqual([
      { key: "high", value: 2 },
      { key: "medium", value: 1 },
      { key: "low", value: 0 },
    ]);
    expect(
      pickAlerts(ROWS, "age", { level: "high", bar: "old" }, NOW).map(
        (a) => a.id
      )
    ).toEqual(["a3"]);
    expect(
      pickAlerts(ROWS, "age", { level: "medium", bar: "old" }, NOW)
    ).toEqual([]);
  });

  it("counts only open alerts as past their deadline", () => {
    const late = { next_escalation_at: "2026-12-22T11:00:00Z" };
    expect(
      pastDeadline(
        [
          alert(late),
          alert({ ...late, status: "acknowledged" }),
          alert({ next_escalation_at: "2026-12-22T13:00:00Z" }),
        ],
        NOW
      )
    ).toBe(1);
  });

  it("names who has waited longest, unanswered first", () => {
    expect(longestWaiting(ROWS, 2, NOW).map((a) => a.id)).toEqual(["a3", "a2"]);
    const answered = ROWS.map((a) => alert({ ...a, status: "acknowledged" }));
    expect(
      longestWaiting([...answered, alert({ id: "a9" })], 2, NOW).map(
        (a) => a.id
      )
    ).toEqual(["a9"]);
    expect(longestWaiting(answered, 1, NOW).map((a) => a.id)).toEqual(["a3"]);
  });
});

describe("a reason in two parts", () => {
  it("does not name the measure twice", () => {
    expect(
      splitReason(
        "Systolic blood pressure: 158 mmHg (Systolic blood pressure above the normal maximum 139 mmHg)"
      )
    ).toEqual({
      found: "Systolic blood pressure: 158 mmHg",
      why: "Above the normal maximum 139 mmHg",
    });
  });

  it("keeps brackets in the measure's own name, and that a value was carried forward", () => {
    expect(
      splitReason(
        "Blood glucose (fasting): 158 mg/dL (Blood glucose (fasting) >= 126 mg/dL) [carried forward]"
      )
    ).toEqual({
      found: "Blood glucose (fasting): 158 mg/dL",
      why: ">= 126 mg/dL, carried forward",
    });
  });

  it("leaves any other sentence as it came", () => {
    const text = "Risk model: the combination of readings needs review.";
    expect(splitReason(text)).toEqual({ found: text, why: "" });
  });
});
