import { describe, expect, it } from "vitest";

import {
  AGAINST_PLAN,
  DRAFT_IN_LIST,
  ISSUED,
  PAID,
  VOIDED,
} from "@/features/platform-admin/testing/billing";

import { currenciesOf, invoicedByMonth, shareOfPlan } from "./charts";

describe("invoiced by month", () => {
  it("adds up paid and waiting money, and leaves drafts and voided ones out", () => {
    const money = invoicedByMonth(
      [DRAFT_IN_LIST, ISSUED, PAID, VOIDED],
      "PKR",
      "2026-12-22"
    );
    expect(money).toMatchObject({
      unit: "PKR",
      paid: 26400,
      waiting: 26400,
      overdue: 0,
    });
    expect(
      money.bars.map((b) => [b.title, b.parts.map((p) => p.value)])
    ).toEqual([
      ["October 2026", [26400, 0]],
      ["November 2026", [0, 26400]],
    ]);
  });

  it("keeps the months between, names another year, and counts what is late", () => {
    const money = invoicedByMonth(
      [
        { ...PAID, period: "2025-12", subtotal: "900.00" },
        { ...ISSUED, period: "2026-02", subtotal: "300.50" },
      ],
      "PKR",
      "2027-01-01"
    );
    expect(money.unit).toBe("PKR");
    expect(money.overdue).toBe(1);
    expect(money.bars.map((b) => b.label)).toEqual(["Dec 25", "Jan", "Feb"]);
    expect(money.bars[1].parts.every((p) => p.value === 0)).toBe(true);
  });

  it("never adds two currencies together", () => {
    const list = [ISSUED, PAID, { ...PAID, currency: "USD" as const }];
    expect(currenciesOf(list)).toEqual(["PKR", "USD"]);
    expect(invoicedByMonth(list, "USD", "2026-12-22").waiting).toBe(0);
  });
});

it("draws only the counters the plan limits, and what is over it apart", () => {
  expect(shareOfPlan(AGAINST_PLAN)).toEqual([
    {
      key: "active_pregnancies",
      label: "Active pregnancies",
      parts: [
        { key: "within", value: 100 },
        { key: "over", value: 22 },
      ],
    },
    {
      key: "readings",
      label: "Readings received",
      parts: [
        { key: "within", value: 90 },
        { key: "over", value: 0 },
      ],
    },
    {
      key: "staff_seats",
      label: "Active staff accounts",
      parts: [
        { key: "within", value: 78 },
        { key: "over", value: 0 },
      ],
    },
  ]);
});
