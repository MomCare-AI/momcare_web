import { describe, expect, it } from "vitest";

import { ApiError } from "@/core/api/request";

import {
  countText,
  daysBetween,
  hoursText,
  minutesText,
  percentText,
  rangeProblem,
  reportErrorText,
} from "./words";

describe("an absent number is never shown as zero", () => {
  it("shows null as a dash and a real 0 as 0%", () => {
    expect(percentText(null)).toBe("—");
    expect(percentText(undefined)).toBe("—");
    expect(percentText(0)).toBe("0%");
    expect(percentText(33.3)).toBe("33.3%");
    expect(minutesText(null)).toBe("—");
    expect(hoursText(null)).toBe("—");
    expect(hoursText(0)).toBe("0 h");
  });

  it("keeps the server's hidden small counts as written", () => {
    expect(countText("<5")).toBe("<5");
    expect(countText(0)).toBe("0");
    expect(countText(1234)).toBe("1,234");
    expect(countText(null)).toBe("—");
  });
});

describe("minutesText", () => {
  it("reads minutes and hours plainly", () => {
    expect(minutesText(0.4)).toBe("under 1 min");
    expect(minutesText(14.5)).toBe("14.5 min");
    expect(minutesText(60)).toBe("1 h");
    expect(minutesText(95)).toBe("1 h 35 min");
  });
});

describe("rangeProblem", () => {
  it("allows an empty range, which is the server's default", () => {
    expect(rangeProblem("", "")).toBeNull();
    expect(rangeProblem("2026-01-01", "")).toBeNull();
  });

  it("counts both end days and refuses more than 366", () => {
    expect(daysBetween("2026-01-01", "2026-01-01")).toBe(1);
    expect(rangeProblem("2026-01-01", "2026-12-31")).toBeNull(); // 365 days
    expect(rangeProblem("2024-01-01", "2024-12-31")).toBeNull(); // 366 days (leap year)
    expect(rangeProblem("2026-01-01", "2027-01-02")).toMatch(/at most 366/);
  });

  it("refuses an end before the start", () => {
    expect(rangeProblem("2026-03-02", "2026-03-01")).toMatch(/before/);
  });
});

describe("reportErrorText", () => {
  it("prefers the server's own words for a date", () => {
    const e = new ApiError("Bad", 400, undefined, {
      from: ["Enter a date as YYYY-MM-DD."],
    });
    expect(reportErrorText(e)).toBe("Enter a date as YYYY-MM-DD.");
  });

  it("reads a date message nested under filters (an export)", () => {
    const e = new ApiError("Bad", 400, undefined, {
      "filters.to": ["A report can cover at most 366 days."],
    });
    expect(reportErrorText(e)).toMatch(/366/);
  });

  it("explains the throttle", () => {
    expect(
      reportErrorText(new ApiError("Request was throttled.", 429))
    ).toMatch(/Too many export requests/);
  });

  it("falls back to the message", () => {
    expect(
      reportErrorText(
        new ApiError("Reports are for hospital administrators.", 403)
      )
    ).toMatch(/administrators/);
  });
});
