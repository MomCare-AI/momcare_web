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

/**
 * How many: the server sends the returned bands and the handed-over alerts as
 * lists of what moved (``[{serial_number}]``, ``[{id, level, ...}]``), not as
 * numbers, so those two lines never showed (local e2e audit, 17 Dec).
 */
function howMany(value: unknown): number | null {
  if (Array.isArray(value)) return value.length;
  return typeof value === "number" ? value : null;
}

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
  const bands = howMany(summary.bands_returned);
  if (bands !== null) out.push(`${bands} bands returned`);
  const alerts = howMany(summary.alerts_rerouted);
  if (alerts !== null) out.push(`${alerts} live alerts handed over`);
  return out;
}
