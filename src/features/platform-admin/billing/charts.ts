import type { AxisBar } from "@/shared/ui/charts";

import type { AgainstPlan, Counter, Invoice, UsageRow } from "./types";
import { monthLabel } from "./words";

const MOST_MONTHS = 24;

/** "2026-11" → "Nov", or "Nov 25" for another year than the last bar's. */
const shortMonth = (ym: string, year: string) => {
  const [name] = monthLabel(ym).split(" ");
  return ym.startsWith(year)
    ? name.slice(0, 3)
    : `${name.slice(0, 3)} ${ym.slice(2, 4)}`;
};

const nextMonth = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);
};

/** The currencies that issued or paid invoices are in, the most used first. */
export function currenciesOf(invoices: Invoice[]): string[] {
  const counts = new Map<string, number>();
  for (const inv of billed(invoices))
    counts.set(inv.currency, (counts.get(inv.currency) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([c]) => c);
}

/** A draft has no total yet and a void one is owed by nobody: neither is money. */
const billed = (invoices: Invoice[]) =>
  invoices.filter(
    (inv) =>
      (inv.status === "issued" || inv.status === "paid") &&
      inv.subtotal !== null &&
      inv.currency !== ""
  );

export interface MonthMoney {
  bars: AxisBar[];
  /** The currency the axis counts in. */
  unit: string;
  paid: number;
  waiting: number;
  overdue: number;
}

/** What was invoiced for each month in one currency, split into paid and waiting. */
export function invoicedByMonth(
  invoices: Invoice[],
  currency: string,
  today: string
): MonthMoney {
  const rows = billed(invoices).filter((inv) => inv.currency === currency);
  const sum = (list: Invoice[]) =>
    list.reduce((n, inv) => n + Number(inv.subtotal), 0);
  const paid = rows.filter((inv) => inv.status === "paid");
  const waiting = rows.filter((inv) => inv.status === "issued");

  const months = rows.map((inv) => inv.period).sort();
  const last = months.at(-1);
  const all: string[] = [];
  for (let m = months[0]; m && last && m <= last; m = nextMonth(m)) all.push(m);
  const shown = all.slice(-MOST_MONTHS);

  const scaled = (n: number) => Math.round(n * 100) / 100;

  return {
    unit: currency,
    paid: sum(paid),
    waiting: sum(waiting),
    overdue: waiting.filter((inv) => inv.due_on && inv.due_on < today).length,
    bars: shown.map((m) => ({
      key: m,
      label: shortMonth(m, last!.slice(0, 4)),
      title: monthLabel(m),
      parts: [
        { key: "paid", value: scaled(sum(paid.filter((i) => i.period === m))) },
        {
          key: "waiting",
          value: scaled(sum(waiting.filter((i) => i.period === m))),
        },
      ],
    })),
  };
}

export const usedOf = (row: UsageRow, metric: Counter) =>
  row.against_plan.find((a) => a.metric === metric);

/** Used, as a share of what the plan includes: only counters that have a limit. */
export function shareOfPlan(against: AgainstPlan[]): AxisBar[] {
  return against.flatMap((a) => {
    if (!a.included) return [];
    const percent = Math.round((a.used / a.included) * 100);
    return [
      {
        key: a.metric,
        label: a.label,
        parts: [
          { key: "within", value: Math.min(percent, 100) },
          { key: "over", value: Math.max(0, percent - 100) },
        ],
      },
    ];
  });
}
