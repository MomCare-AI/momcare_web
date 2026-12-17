import type { BandStatus } from "../types";

/** Shared label + pill colour for each band status. */
export const BAND_STATUS: Record<BandStatus, { label: string; cls: string }> = {
  in_stock: {
    label: "In stock",
    cls: "border-slate-200 bg-slate-100 text-slate-700",
  },
  deployed: {
    label: "Deployed",
    cls: "border-[var(--c-stable-border)] bg-[var(--c-stable-soft)] text-[var(--c-stable-text)]",
  },
  offline: {
    label: "Offline",
    cls: "border-[var(--c-moderate-border)] bg-[var(--c-moderate-soft)] text-[var(--c-moderate-text)]",
  },
  low_battery: {
    label: "Low battery",
    cls: "border-[var(--c-moderate-border)] bg-[var(--c-moderate-soft)] text-[var(--c-moderate-text)]",
  },
  recall_pending: {
    label: "Recall requested",
    cls: "border-orange-200 bg-orange-50 text-orange-800",
  },
  returned: { label: "Returned", cls: "border-sky-200 bg-sky-50 text-sky-800" },
  retired: {
    label: "Retired",
    cls: "border-[var(--c-high-border)] bg-[var(--c-high-soft)] text-[var(--c-high-text)]",
  },
};
