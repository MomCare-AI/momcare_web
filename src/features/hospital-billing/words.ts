import { isoToZonedInput, formatDay } from "@/shared/lib/zoned";
import type {
  AgainstPlan,
  InvoiceStatus,
} from "@/features/platform-admin/billing/types";
import { count, money } from "@/features/platform-admin/billing/words";

export { count, money };
export {
  COUNTER_LABEL,
  INVOICE_STATUS,
  SUBSCRIPTION_STATUS,
  monthLabel,
} from "@/features/platform-admin/billing/words";

/** An invoice's states a hospital can see. A draft never reaches it. */
export const STATUS_FILTERS: {
  value: "" | Exclude<InvoiceStatus, "draft">;
  label: string;
}[] = [
  { value: "", label: "All" },
  { value: "issued", label: "Issued, not yet paid" },
  { value: "paid", label: "Paid" },
  { value: "void", label: "Void" },
];

export const SOURCE_LABEL: Record<string, string> = {
  manual: "Typed by staff",
  device: "From a band",
  lab_report: "From a verified lab report",
};

/** The calendar day an instant falls on, on the hospital's own clock, as `7 Dec 2026`. */
export const dayOn = (
  iso: string | null | undefined,
  zone: string | null
): string => (iso ? formatDay(isoToZonedInput(iso, zone).slice(0, 10)) : "");

/** "1 Dec 2026 to 31 Dec 2026", either end left out when the server has none. */
export function periodText(start: string | null, end: string | null): string {
  if (start && end) return `${formatDay(start)} to ${formatDay(end)}`;
  if (start) return `From ${formatDay(start)}`;
  if (end) return `Until ${formatDay(end)}`;
  return "";
}

/** How much of a counter was used beside what the plan includes. Said, never enforced. */
export function usedText(row: AgainstPlan): string {
  const decimals = row.metric === "storage_mb" ? 2 : 0;
  const used = `${count(row.used, decimals)} ${row.unit}`.trim();
  if (row.included === null) return `${used} · the plan sets no limit`;
  return `${used} of ${count(row.included, decimals)} included`;
}

/** One line for a priced invoice line, in plain words. */
export function lineText(
  l: {
    code: string;
    quantity: number | string;
    unit_price: string;
    used?: string;
    included?: string;
  },
  currency: string
): string {
  if (l.code === "plan") return "Monthly price";
  return `${count(Number(l.used))} used, ${count(Number(l.included))} included, ${count(Number(l.quantity), 2)} charged at ${money(l.unit_price, currency)} each`;
}

/**
 * The AI cost the provider reported, as the platform console writes it
 * (`US$ 0.024`): no trailing zeros, and a very small amount keeps enough
 * digits not to read as nothing.
 */
export function aiCost(cost: string): string {
  const n = Number(cost);
  if (!Number.isFinite(n)) return `US$ ${cost}`;
  const text =
    n > 0 && n < 0.0001
      ? n.toLocaleString("en-US", { maximumSignificantDigits: 2 })
      : n.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 4,
        });
  return `US$ ${text}`;
}
