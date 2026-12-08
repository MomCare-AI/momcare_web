import { describe, expect, it } from "vitest";

import { dayString, isoToLocal, localToIso } from "./dates";

describe("camp date helpers", () => {
  it("round-trips a local date and time through the ISO form", () => {
    expect(isoToLocal(localToIso("2026-12-10T09:30"))).toBe("2026-12-10T09:30");
  });

  it("builds YYYY-MM-DD for today and for earlier days, across a month end", () => {
    const day = new Date(2026, 11, 2, 12, 0);
    expect(dayString(day)).toBe("2026-12-02");
    expect(dayString(day, 29)).toBe("2026-11-03");
  });
});
