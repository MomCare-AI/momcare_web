import { describe, expect, it } from "vitest";

import { ago, day, dayTime, dayWord, daysFromToday } from "./when";

const NOW = new Date(2026, 11, 22, 15, 0).getTime();
const at = (d: number, h = 9) => new Date(2026, 11, d, h, 30).toISOString();

describe("the portal's dates", () => {
  it("writes a day the same way everywhere, plain dates never shifting", () => {
    expect(day("2026-12-22")).toBe("22 Dec 2026");
    expect(day(at(22))).toBe("22 Dec 2026");
    expect(dayTime(at(22))).toBe("22 Dec 2026, 09:30");
    expect(day(null)).toBe("");
  });

  it("says how long ago, and the date once that says more", () => {
    expect(ago(at(22, 13), NOW)).toBe("1 hr ago");
    expect(ago(new Date(2026, 9, 1).toISOString(), NOW)).toBe("1 Oct 2026");
  });

  it("counts calendar days, not hours", () => {
    expect(daysFromToday(at(22, 23), NOW)).toBe(0);
    expect(daysFromToday(at(23, 0), NOW)).toBe(1);
    expect(daysFromToday("2026-12-20", NOW)).toBe(-2);
    expect(dayWord(at(21), NOW)).toBe("Yesterday");
    expect(dayWord("2026-12-23", NOW)).toBe("Tomorrow");
    expect(dayWord("2026-12-30", NOW)).toBe("30 Dec 2026");
  });
});
