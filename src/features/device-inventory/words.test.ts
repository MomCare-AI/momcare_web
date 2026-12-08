import { describe, expect, it } from "vitest";

import { FAULTY, IN_STOCK, NGO_BAND, WORN } from "./testing/devices";
import {
  REASON_MAX,
  coverageLine,
  coveragePercent,
  daysInMonth,
  monthLabel,
  reasonProblem,
  statusChoices,
  statusConsequence,
} from "./words";

describe("statusChoices", () => {
  it("offers the other three to a band in stock", () => {
    expect(statusChoices(IN_STOCK)).toEqual(["returned", "faulty", "lost"]);
  });

  it("offers every other status to a faulty band, including back in stock", () => {
    expect(statusChoices(FAULTY)).toEqual(["in_stock", "returned", "lost"]);
  });

  it("never sends a worn band straight back to stock", () => {
    expect(statusChoices(WORN)).toEqual(["returned", "faulty", "lost"]);
  });

  it("offers nothing for an NGO's band, whatever its state", () => {
    expect(statusChoices(NGO_BAND)).toEqual([]);
    expect(statusChoices({ status: "in_stock", is_ngo_owned: true })).toEqual(
      []
    );
  });

  it("treats a missing NGO flag as the hospital's own band", () => {
    expect(statusChoices({ status: "lost" })).toEqual([
      "in_stock",
      "returned",
      "faulty",
    ]);
  });
});

describe("statusConsequence", () => {
  it("says a worn band comes off her at once and her readings stay", () => {
    expect(statusConsequence(WORN, "faulty")).toBe(
      "Ayesha Khan will stop being monitored by this band straight away. Readings already stored stay in her record."
    );
  });

  it("copes with no name", () => {
    expect(
      statusConsequence({ status: "assigned", wearer_name: "  " }, "lost")
    ).toMatch(/^the woman wearing it will stop being monitored/);
  });

  it("says a band back in stock can be given again", () => {
    expect(statusConsequence(FAULTY, "in_stock")).toBe(
      "The band can be given to another woman."
    );
  });

  it("says a band set aside stays out of the stock that can be given out", () => {
    expect(statusConsequence(IN_STOCK, "faulty")).toMatch(
      /stays out of the stock list/
    );
  });
});

describe("reasonProblem", () => {
  it("is optional and has the server's limit", () => {
    expect(reasonProblem("")).toBeNull();
    expect(reasonProblem("a".repeat(REASON_MAX))).toBeNull();
    expect(reasonProblem("a".repeat(REASON_MAX + 1))).toBe(
      "The reason must be 500 characters or fewer."
    );
  });
});

describe("coverage wording", () => {
  it("names the month", () => {
    expect(monthLabel("2026-12")).toBe("December 2026");
    expect(monthLabel("2026-01")).toBe("January 2026");
    expect(monthLabel("2026-13")).toBe("2026-13");
    expect(monthLabel("soon")).toBe("soon");
  });

  it("knows how long a month is, leap years included", () => {
    expect(daysInMonth("2026-12")).toBe(31);
    expect(daysInMonth("2026-11")).toBe(30);
    expect(daysInMonth("2026-02")).toBe(28);
    expect(daysInMonth("2028-02")).toBe(29);
    expect(daysInMonth("odd")).toBe(31);
  });

  it("says what happened, never zero percent", () => {
    expect(coverageLine({ reading_days: 0, windows: 0 })).toBe("No data");
    expect(coverageLine({ reading_days: 1, windows: 1 })).toBe(
      "1 day with data, 1 window"
    );
    expect(coverageLine({ reading_days: 7, windows: 310 })).toBe(
      "7 days with data, 310 windows"
    );
  });

  it("shows how much of the month had data, within 0 to 100", () => {
    expect(coveragePercent({ month: "2026-11", reading_days: 30 })).toBe(100);
    expect(coveragePercent({ month: "2026-11", reading_days: 15 })).toBe(50);
    expect(coveragePercent({ month: "2026-12", reading_days: 7 })).toBe(23);
    expect(coveragePercent({ month: "2026-12", reading_days: 0 })).toBe(0);
    expect(coveragePercent({ month: "2026-02", reading_days: 40 })).toBe(100);
    expect(coveragePercent({ month: "2026-02", reading_days: -3 })).toBe(0);
  });
});
