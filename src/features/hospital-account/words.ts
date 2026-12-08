import { formatZoned } from "@/shared/lib/zoned";
import { checkText } from "@/shared/lib/validation";

import type { ClosureRequest, ClosureStatus } from "./types";

/** What the server checks on the bytes: JPEG, PNG, WebP or PDF. The browser's guess is a first, friendly check only. */
export const LICENCE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;
export const LICENCE_ACCEPT = ".jpg,.jpeg,.png,.webp,.pdf";
/** Images are refused above 10 MB and PDFs above 20 MB: one friendly limit for both. */
export const LICENCE_MAX_BYTES = 10 * 1024 * 1024;

export const REASON_MAX = 1000;

/** A reason to show before the file leaves the browser; null when it can go. The server checks the bytes again. */
export function licenceProblem(file: File | null): string | null {
  if (!file) return "Choose the scan of your licence first.";
  if (file.size === 0) return "That file is empty.";
  if (!(LICENCE_TYPES as readonly string[]).includes(file.type))
    return "Use a JPEG, PNG, WebP or PDF file.";
  if (file.size > LICENCE_MAX_BYTES) return "That file is larger than 10 MB.";
  return null;
}

export function reasonProblem(reason: string): string | null {
  return checkText(reason, "The reason", { max: REASON_MAX });
}

export const CLOSURE_STATUS: Record<
  ClosureStatus,
  { label: string; badge: string }
> = {
  pending: {
    label: "Waiting for a decision",
    badge: "mc-badge mc-badge-medium",
  },
  approved: { label: "Approved", badge: "mc-badge mc-badge-high" },
  dismissed: { label: "Not approved", badge: "mc-badge mc-badge-neutral" },
};

/** Plain words for what asking does; the question the confirmation dialog puts. */
export const CLOSURE_WARNING =
  "If a MomCare administrator approves this, nobody at your hospital will be able to sign in. Records are kept, not deleted. Until then everything works as it does today.";

export const CLOSURE_ALREADY_PENDING =
  "A request is already waiting for a decision.";

export function uploadedText(
  iso: string | null,
  zone: string | null | undefined
): string {
  return iso
    ? `On file since ${formatZoned(iso, zone)}.`
    : "No scan is on file.";
}

export function linkMinutes(expiresIn: number): number {
  return Math.max(1, Math.round(expiresIn / 60));
}

/** What a request says now, in one sentence for the top of the card. */
export function closureSummary(
  r: ClosureRequest,
  zone: string | null | undefined
): string {
  const asked = `Asked by ${r.requested_by_name || "a hospital administrator"} on ${formatZoned(r.created_at, zone)}.`;
  if (r.status === "pending")
    return `${asked} A MomCare administrator has not decided yet.`;
  const by = r.reviewed_by_name || "a MomCare administrator";
  const when = r.reviewed_at ? ` on ${formatZoned(r.reviewed_at, zone)}` : "";
  return r.status === "approved"
    ? `${asked} Approved by ${by}${when}.`
    : `${asked} Not approved by ${by}${when}. Your hospital stays as it was.`;
}

/** A new request may be made unless one is waiting. */
export function canAsk(latest: ClosureRequest | null | undefined): boolean {
  return !latest || latest.status !== "pending";
}
