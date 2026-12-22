import { describe, expect, it } from "vitest";

import { USAGE } from "./testing/billing";
import {
  aiCost,
  SOURCE_LABEL,
  STATUS_FILTERS,
  dayOn,
  lineText,
  periodText,
  usedText,
} from "./words";

const row = (metric: string) =>
  USAGE.against_plan.find((r) => r.metric === metric)!;

describe("what was used, beside what the plan includes", () => {
  it("says the amount used and the amount included", () => {
    expect(usedText(row("active_pregnancies"))).toBe(
      "210 pregnancies of 200 included"
    );
  });

  it("says so when the plan sets no limit, and never calls that zero", () => {
    expect(usedText(row("emails"))).toBe("90 emails · the plan sets no limit");
  });

  it("treats a limit of zero as a limit, not as none", () => {
    expect(usedText({ ...row("readings"), included: 0 })).toBe(
      "1,200 readings of 0 included"
    );
  });

  it("keeps the decimals of stored files and of nothing else", () => {
    expect(usedText(row("storage_mb"))).toBe("12.5 MB of 500 included");
    expect(usedText({ ...row("readings"), used: 1200.5 })).toBe(
      "1,201 readings of 50,000 included"
    );
  });
});

describe("dates", () => {
  it("gives the period as two calendar days, never shifted by anyone's zone", () => {
    expect(periodText("2026-12-01", "2026-12-31")).toBe(
      "1 Dec 2026 to 31 Dec 2026"
    );
  });

  it("gives one end when the other is missing, and nothing when both are", () => {
    expect(periodText("2026-12-01", null)).toBe("From 1 Dec 2026");
    expect(periodText(null, "2026-12-31")).toBe("Until 31 Dec 2026");
    expect(periodText(null, null)).toBe("");
  });

  it("reads an instant on the hospital's own clock", () => {
    // 20:30 UTC on the 30th is already the 1st in Karachi.
    expect(dayOn("2026-11-30T20:30:00Z", "Asia/Karachi")).toBe("1 Dec 2026");
    expect(dayOn("2026-11-30T20:30:00Z", "America/New_York")).toBe(
      "30 Nov 2026"
    );
    expect(dayOn(null, "Asia/Karachi")).toBe("");
  });
});

describe("invoice lines", () => {
  it("calls the plan line the monthly price", () => {
    expect(
      lineText({ code: "plan", quantity: 1, unit_price: "26000.00" }, "PKR")
    ).toBe("Monthly price");
  });

  it("keeps two decimals for what was charged and none for what was used or included", () => {
    expect(
      lineText(
        {
          code: "active_pregnancies",
          quantity: "10.5",
          unit_price: "100.00",
          used: "210.4",
          included: "199.6",
        },
        "PKR"
      )
    ).toBe("210 used, 200 included, 10.5 charged at PKR 100.00 each");
  });

  it("says how much was used, included and charged, and at what price", () => {
    expect(
      lineText(
        {
          code: "active_pregnancies",
          quantity: "10",
          unit_price: "100.00",
          used: "210",
          included: "200",
        },
        "PKR"
      )
    ).toBe("210 used, 200 included, 10 charged at PKR 100.00 each");
  });
});

describe("the invoice filter", () => {
  it("never offers a draft, which a hospital cannot see", () => {
    expect(STATUS_FILTERS.map((f) => f.value)).toEqual([
      "",
      "issued",
      "paid",
      "void",
    ]);
  });

  it("names each choice in plain words", () => {
    expect(STATUS_FILTERS.map((f) => f.label)).toEqual([
      "All",
      "Issued, not yet paid",
      "Paid",
      "Void",
    ]);
  });
});

describe("where a reading came from", () => {
  it("says it in plain words", () => {
    expect(SOURCE_LABEL).toEqual({
      manual: "Typed by staff",
      device: "From a band",
      lab_report: "From a verified lab report",
    });
  });
});

describe("the AI cost", () => {
  it("drops trailing zeros the way the console does", () => {
    expect(aiCost("0.02400000")).toBe("US$ 0.024");
    expect(aiCost("0.1234")).toBe("US$ 0.1234");
    expect(aiCost("12.5")).toBe("US$ 12.50");
  });
  it("keeps a very small amount from reading as nothing", () => {
    expect(aiCost("0.00004000")).toBe("US$ 0.00004");
  });
});
