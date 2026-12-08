import type { SignedLink } from "@/features/platform-admin/types";

/** `GET/POST /api/organization/me/license-image/`: whether a scan is on file, and a short signed link to it. */
export interface LicenceScan {
  uploaded: boolean;
  uploaded_at: string | null;
  /** Null when nothing is on file. Every link made is audited. */
  link: SignedLink | null;
}

/** pending until a platform administrator decides; approved closes the hospital, dismissed leaves it as it was. */
export type ClosureStatus = "pending" | "approved" | "dismissed";

/** `GET/POST /api/organization/me/deactivation-request/`: the hospital's most recent request to close. */
export interface ClosureRequest {
  id: string;
  reason: string;
  status: ClosureStatus;
  status_display: string;
  requested_by_name: string;
  reviewed_by_name: string;
  review_note: string;
  reviewed_at: string | null;
  created_at: string;
}
