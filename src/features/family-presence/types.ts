/**
 * The public "I am with her" link a family member opens from a High-alert email.
 * Contract: `GET/POST /api/public/acknowledge-presence/` (no sign-in).
 */

/** Why a link cannot be used: already used (409), expired (410), or not one of ours (404). */
export type DeadState = "used" | "expired" | "invalid";

/** What the GET says about a link that can still be used. Every name is optional: the page copes without. */
export interface PresenceLook {
  status: "valid";
  patient_first_name?: string;
  hospital_name?: string;
  contact_name?: string;
}

export interface PresenceConfirmed {
  status: "confirmed";
  detail?: string;
  confirmed_at?: string | null;
}

/** What the page makes of any answer. A network or server failure is not a dead link: she can try again. */
export type PresenceOutcome<T> =
  | { kind: "ok"; data: T }
  | { kind: "dead"; state: DeadState; message: string }
  | { kind: "retry"; message: string };
