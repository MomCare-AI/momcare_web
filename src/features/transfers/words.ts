import type { TransferReason, TransferStatus } from "./types";

export const REASONS: { value: TransferReason; label: string }[] = [
  { value: "higher_level_care", label: "She needs a higher level of care" },
  { value: "specialist_service", label: "She needs a specialist service" },
  { value: "relocation", label: "She is moving" },
  { value: "patient_request", label: "She asked to move" },
  { value: "capacity", label: "This hospital is at capacity" },
  { value: "other", label: "Another reason" },
];

export const STATUS_BADGE: Record<TransferStatus, string> = {
  requested: "mc-badge-info",
  accepted: "mc-badge-info",
  declined: "mc-badge-high",
  cancelled: "mc-badge-neutral",
  completed: "mc-badge-stable",
};

export const NOTE_MAX = 2000;

/** What moved, in the words staff use, from the summary the server sends after completion. */
export function summaryLines(summary: Record<string, unknown>): string[] {
  const out: string[] = [];
  const rows = summary.rows_moved;
  if (rows && typeof rows === "object") {
    const total = Object.values(rows as Record<string, unknown>).reduce<number>(
      (a, n) => a + (typeof n === "number" ? n : 0),
      0
    );
    out.push(`${total} records moved to the new hospital`);
  }
  if (typeof summary.appointments_cancelled === "number")
    out.push(`${summary.appointments_cancelled} future appointments cancelled`);
  if (typeof summary.bands_returned === "number")
    out.push(`${summary.bands_returned} bands returned`);
  if (typeof summary.alerts_rerouted === "number")
    out.push(`${summary.alerts_rerouted} live alerts handed over`);
  return out;
}
