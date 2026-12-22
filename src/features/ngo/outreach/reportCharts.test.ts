import { describe, expect, it } from "vitest";

import { chartsOf } from "./reportCharts";

describe("report charts", () => {
  it("never mixes camps with the people who came", () => {
    const charts = chartsOf("camps", {
      scheduled: 1,
      held: 5,
      cancelled: 0,
      expected_attendance_at_held_camps: 265,
      actual_attendance: 234,
    });
    expect(charts.map((c) => c.unit)).toEqual([
      "Number of camps",
      "People at camps",
    ]);
  });

  it("draws no bar for a count the server hid, and names it", () => {
    const [chart] = chartsOf("applications", {
      received: 16,
      approved: 8,
      rejected: "<5",
      pending: "withheld",
    });
    expect(chart.bars.map((b) => b.key)).toEqual(["received", "approved"]);
    expect(chart.hidden).toEqual(["Rejected", "Pending"]);
  });

  it("draws nothing for zeros, one number or a section it does not know", () => {
    expect(
      chartsOf("reach", { women_reached: 0, newly_registered: 0 })
    ).toEqual([]);
    expect(chartsOf("reach", { women_reached: 9 })).toEqual([]);
    expect(chartsOf("something_new", { a: 1, b: 2 })).toEqual([]);
  });
});
