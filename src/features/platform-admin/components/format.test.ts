import { afterEach, describe, expect, it, vi } from "vitest";

import { fmtDate } from "./format";

describe("fmtDate", () => {
  afterEach(() => vi.restoreAllMocks());

  it("formats a date-only value as a calendar day, in UTC", () => {
    // Review batch 46: "2026-12-31" is UTC midnight; shown in a zone west of
    // UTC it read 30 Dec (an invoice due date, a trial end).
    const spy = vi.spyOn(Date.prototype, "toLocaleDateString");
    fmtDate("2026-12-31");
    expect(spy.mock.calls[0][1]).toMatchObject({ timeZone: "UTC" });
  });

  it("shows a moment in the reader's own zone", () => {
    const spy = vi.spyOn(Date.prototype, "toLocaleDateString");
    fmtDate("2027-01-01T02:00:00Z");
    expect(spy.mock.calls[0][1]).not.toHaveProperty("timeZone");
  });
});
