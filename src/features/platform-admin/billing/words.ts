import type { Counter, InvoiceStatus, SubscriptionStatus } from "./types";

/** Money is shown in one fixed locale so a figure reads the same whoever opens it. */
export function money(
  amount: string | number | null | undefined,
  currency: string
): string {
  if (amount === null || amount === undefined || amount === "") return "—";
  const n = Number(amount);
  if (!Number.isFinite(n)) return String(amount);
  return `${currency ? `${currency} ` : ""}${n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** A count with thousands separators; storage keeps its decimals. */
export const count = (n: number | null | undefined, decimals = 0) =>
  n === null || n === undefined
    ? "—"
    : n.toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: decimals,
      });

export const COUNTER_LABEL: Record<Counter, string> = {
  active_pregnancies: "Active pregnancies",
  readings: "Readings received",
  ai_calls: "AI calls",
  emails: "Emails sent",
  storage_mb: "Stored files (MB)",
  staff_seats: "Active staff accounts",
};

export const INVOICE_STATUS: Record<
  InvoiceStatus,
  { label: string; badge: string }
> = {
  draft: { label: "Draft", badge: "mc-badge mc-badge-neutral" },
  issued: { label: "Issued", badge: "mc-badge mc-badge-info" },
  paid: { label: "Paid", badge: "mc-badge mc-badge-stable" },
  void: { label: "Void", badge: "mc-badge mc-badge-high" },
};

export const SUBSCRIPTION_STATUS: Record<
  SubscriptionStatus,
  { label: string; badge: string }
> = {
  trialing: { label: "Trial", badge: "mc-badge mc-badge-info" },
  active: { label: "Active", badge: "mc-badge mc-badge-stable" },
  past_due: { label: "Past due", badge: "mc-badge mc-badge-medium" },
  cancelled: { label: "Cancelled", badge: "mc-badge mc-badge-neutral" },
};

/** "2026-11" -> "November 2026". */
export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** This month as YYYY-MM in UTC, the way the server counts months. */
export const thisMonth = () => new Date().toISOString().slice(0, 7);

/** The month before this one, as YYYY-MM in UTC: the newest month an invoice can be issued for. */
export function lastMonth(): string {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1))
    .toISOString()
    .slice(0, 7);
}
