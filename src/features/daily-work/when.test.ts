import { describe, expect, it } from "vitest";

import { ago, dayName, dayOffset, lasted, stamp } from "./when";

const NOW = new Date(2026, 11, 22, 9, 0).getTime();
const at = (d: number, h: number, m = 0) =>
  new Date(2026, 11, d, h, m).toISOString();

describe("times on the daily work pages", () => {
  it("writes a date the same way whatever the browser's language", () => {
    expect(stamp(new Date(2026, 8, 7, 5, 4).toISOString())).toBe(
      "7 Sep 2026, 05:04"
    );
    expect(stamp(null)).toBe("");
  });

  it("says how long something has lasted, never below nought", () => {
    expect(lasted(at(22, 8, 56), NOW)).toBe("4 min");
    expect(lasted(at(22, 8), NOW)).toBe("1 hour");
    expect(lasted(at(20, 9), NOW)).toBe("2 days");
    expect(ago(at(22, 9), NOW)).toBe("just now");
    expect(ago(at(23, 9), NOW)).toBe("just now");
  });

  it("names a day by the calendar, not by 24 hours", () => {
    expect(dayName(at(22, 0, 5), NOW)).toBe("Today");
    expect(dayName(at(21, 23, 55), NOW)).toBe("Yesterday");
    expect(dayName(at(20, 23), NOW)).toBe("Sun 20 Dec 2026");
    expect(dayOffset(at(23, 0), NOW)).toBe(1);
  });
});
