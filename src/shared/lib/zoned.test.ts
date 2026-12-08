import { describe, expect, it } from "vitest";

import {
  addDays,
  formatClock,
  formatDay,
  formatZoned,
  isoToZonedInput,
  todayIn,
  zonedInputToIso,
} from "./zoned";

describe("wall-clock times in a branch's zone", () => {
  it("reads a typed time as that zone's clock, not the browser's", () => {
    // Karachi is UTC+5, all year.
    expect(zonedInputToIso("2026-12-10T09:30", "Asia/Karachi")).toBe(
      "2026-12-10T04:30:00.000Z"
    );
    // New York is UTC-5 in December, UTC-4 in July.
    expect(zonedInputToIso("2026-12-10T09:30", "America/New_York")).toBe(
      "2026-12-10T14:30:00.000Z"
    );
    expect(zonedInputToIso("2026-07-10T09:30", "America/New_York")).toBe(
      "2026-07-10T13:30:00.000Z"
    );
  });

  it("round-trips an instant through the input and back", () => {
    const iso = "2026-12-10T04:30:00.000Z";
    const input = isoToZonedInput(iso, "Asia/Karachi");
    expect(input).toBe("2026-12-10T09:30");
    expect(zonedInputToIso(input, "Asia/Karachi")).toBe(iso);
  });

  it("refuses text that is not a date and time", () => {
    expect(zonedInputToIso("tomorrow", "Asia/Karachi")).toBeNull();
    expect(zonedInputToIso("2026-12-10", "Asia/Karachi")).toBeNull();
  });

  it("knows what day it is where the branch is", () => {
    const lateUtc = Date.UTC(2026, 11, 9, 22, 0); // 22:00 UTC on the 9th
    expect(todayIn("UTC", lateUtc)).toBe("2026-12-09");
    expect(todayIn("Asia/Karachi", lateUtc)).toBe("2026-12-10"); // already past midnight there
    expect(todayIn("Pacific/Honolulu", lateUtc)).toBe("2026-12-09");
  });

  it("formats the clock and the day in that zone", () => {
    expect(formatClock("2026-12-10T04:30:00.000Z", "Asia/Karachi")).toBe(
      "09:30"
    );
    expect(formatZoned("2026-12-10T04:30:00.000Z", "Asia/Karachi")).toMatch(
      /Thu.*10 Dec.*09:30/
    );
    expect(formatZoned(null, "Asia/Karachi")).toBe("");
  });

  it("falls back to the browser's zone for a name it does not know", () => {
    expect(zonedInputToIso("2026-12-10T09:30", "Not/AZone")).toMatch(
      /^2026-12-10T/
    );
    expect(zonedInputToIso("2026-12-10T09:30", null)).toMatch(/^2026-12-10T/);
  });

  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("formatDay", () => {
  it("shows the calendar date as written, whatever zone the viewer is in", () => {
    expect(formatDay("2026-12-07")).toBe("7 Dec 2026");
    expect(formatDay("2026-01-01")).toBe("1 Jan 2026");
    expect(formatDay("")).toBe("");
    expect(formatDay(null)).toBe("");
    expect(formatDay("not a date")).toBe("not a date");
  });
});
