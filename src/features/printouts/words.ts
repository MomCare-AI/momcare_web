import { ApiError } from "@/core/api/request";

import type { PrintoutKind, PrintoutStatus } from "./types";

export const POLL_MS = 2000;

export const FEATURE_OFF_TEXT =
  "Printouts are switched off for this hospital. Ask your platform administrator if this is not expected.";

export const isFeatureOff = (e: unknown) =>
  e instanceof ApiError && e.code === "feature_disabled";

export const KIND_LABEL: Record<PrintoutKind, string> = {
  antenatal_card: "Antenatal card",
  discharge_summary: "Discharge summary",
};

export const KIND_TEXT: Record<PrintoutKind, string> = {
  antenatal_card:
    "Her details (national ID masked), dating, history flags, visits, WHO contacts, reminders done, latest labs and emergency contacts. Can be printed at any time.",
  discharge_summary:
    "The birth, the babies, complications, postnatal contacts with family planning, care-plan medicines and the follow-up. Needs the birth recorded, or her care to have ended.",
};

export const STATUS_LABEL: Record<PrintoutStatus, string> = {
  queued: "Waiting to start",
  running: "Being built",
  ready: "Ready",
  failed: "Failed",
  expired: "Expired",
};

export const STATUS_BADGE: Record<PrintoutStatus, string> = {
  queued: "mc-badge-neutral",
  running: "mc-badge-info",
  ready: "mc-badge-stable",
  failed: "mc-badge-high",
  expired: "mc-badge-neutral",
};

export const isBuilding = (s: PrintoutStatus) =>
  s === "queued" || s === "running";

/** "5 minutes" for 300 seconds; a link under a minute is said in seconds. */
export function linkLife(seconds: number): string {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  const m = Math.round(seconds / 60);
  return `${m} minute${m === 1 ? "" : "s"}`;
}
