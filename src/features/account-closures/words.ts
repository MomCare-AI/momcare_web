import type { ClosureDecision, ClosureRequest, ClosureStatus } from "./types";

export const NOTE_MAX = 500;
export const REASON_MAX = 500;

export const STATUS_FILTERS: { value: "" | ClosureStatus; label: string }[] = [
  { value: "pending", label: "Waiting" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
  { value: "", label: "All" },
];

export const STATUS_LABEL: Record<ClosureStatus, string> = {
  pending: "Waiting",
  completed: "Completed",
  rejected: "Rejected",
};

export const STATUS_BADGE: Record<ClosureStatus, string> = {
  pending: "mc-badge mc-badge-medium",
  completed: "mc-badge mc-badge-neutral",
  rejected: "mc-badge mc-badge-stable",
};

/** Who she is on this screen: the account's name, else her record's own copy (kept after a closure), else the e-mail. */
export const personName = (r: ClosureRequest): string =>
  r.account.name || r.patient?.name || r.account.email;

/** What was done to the account, in words (shown once a request is completed). */
export function summaryLines(
  s: NonNullable<ClosureRequest["summary"]>
): string[] {
  const out: string[] = [];
  if (s.sessions_ended !== undefined)
    out.push(
      `${s.sessions_ended} sign-in ${s.sessions_ended === 1 ? "session" : "sessions"} ended`
    );
  if (s.account_fields_cleared !== undefined) {
    // A list of field names from the server: count it, never print it.
    const cleared = Array.isArray(s.account_fields_cleared)
      ? s.account_fields_cleared.length
      : s.account_fields_cleared;
    out.push(`${cleared} account details cleared`);
  }
  if (s.profile_cleared) out.push("Profile details cleared");
  if (s.join_requests_withdrawn !== undefined)
    out.push(`${s.join_requests_withdrawn} join requests withdrawn`);
  if (s.account_contacts_deactivated !== undefined)
    out.push(
      `${s.account_contacts_deactivated} emergency contacts removed from the account`
    );
  if (s.clinical_record === "retained")
    out.push("Medical record kept unchanged");
  return out;
}

/** The words of each decision's dialog, and what the page says once it is made. */
export const DECISION: Record<
  ClosureDecision,
  {
    title: (name: string) => string;
    subtitle: string;
    field: string;
    hint: string;
    confirm: string;
    pending: string;
    done: string;
    danger: boolean;
  }
> = {
  complete: {
    title: (name) => `Close ${name}'s account`,
    subtitle:
      "Her sign-in is removed now and cannot be restored. Her name, phone and address on the account are cleared. Her medical record at this hospital is kept exactly as it is.",
    field: "Note",
    hint: "Optional. Kept with the decision.",
    confirm: "Close the account",
    pending: "Closing…",
    done: "Account closed. Her medical record was kept.",
    danger: true,
  },
  reject: {
    title: (name) => `Keep ${name}'s account open`,
    subtitle:
      "The account stays open and she keeps signing in. She reads your reason in the app.",
    field: "Reason",
    hint: "Required. She will read this.",
    confirm: "Keep it open",
    pending: "Saving…",
    done: "Request rejected. Her account stays open; she reads your reason in the app.",
    danger: false,
  },
};

/** What is wrong with the text before it is sent: the server checks the same things again. */
export function decisionProblem(
  decision: ClosureDecision,
  text: string
): string | null {
  if (decision === "reject" && !text.trim())
    return "Give a reason: she reads it in the app.";
  const max = decision === "reject" ? REASON_MAX : NOTE_MAX;
  if (text.trim().length > max) return `Keep it to ${max} characters or fewer.`;
  return null;
}
