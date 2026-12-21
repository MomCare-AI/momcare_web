import { ApiError } from "@/core/api/request";

import type { CareMessage, InboxRow, InboxStatus } from "./types";

/** The server's limits (`messaging/models.py`: MAX_TEXT, MAX_NOTE). */
export const MAX_REPLY = 1000;
export const MAX_NOTE = 500;

export const FEATURE_OFF_TEXT =
  "Care messages are switched off for this hospital. Only the platform administrator can turn them on.";

export const isFeatureOff = (e: unknown) =>
  e instanceof ApiError && e.code === "feature_disabled";

export const isNothingOpen = (e: unknown) =>
  e instanceof ApiError && e.code === "nothing_open";

/** What every message screen says, so nobody reads the inbox as a monitored line. */
export const EXPECTATION_TEXT =
  "Mothers are told to use SOS or report a danger sign for anything urgent; replies are expected within 24 hours.";

export const DANGER_SIGN_TEXT =
  "Her app showed the danger-sign card (SOS / report a sign). This message did not raise an alert. Call her if needed.";

export const SELF_HARM_TEXT = "Possible self-harm wording; contact her now";

/** The inbox chip for a conversation with possible self-harm wording open. */
export const NEEDS_CALL_TEXT = "Needs a call now";

/**
 * The server's order (urgent, overdue, oldest due), with any conversation holding possible self-harm wording
 * moved to the top of the page; the rest keep their order. The server ranks self-harm as urgent, so this only
 * reorders within the urgent rows it already put first.
 */
export function selfHarmFirst(rows: InboxRow[]): InboxRow[] {
  return [
    ...rows.filter((r) => r.has_open_self_harm),
    ...rows.filter((r) => !r.has_open_self_harm),
  ];
}

export const STATUS_FILTERS: { value: InboxStatus; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "urgent", label: "Urgent" },
  { value: "overdue", label: "Overdue" },
  { value: "handled", label: "Handled" },
];

export const isInboxStatus = (v: string | null): v is InboxStatus =>
  STATUS_FILTERS.some((f) => f.value === v);

export const EMPTY_TEXT: Record<InboxStatus, string> = {
  open: "No message is waiting for an answer.",
  urgent: "No urgent message is waiting.",
  overdue: "No message is past its 24-hour target.",
  handled: "No answered conversations yet.",
};

/** "3 h", "1 d 4 h", "25 min": a short span, rounded down, never negative. */
export function spanText(ms: number): string {
  const minutes = Math.max(0, Math.floor(ms / 60000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return rest ? `${days} d ${rest} h` : `${days} d`;
}

/** "Due in 5 h" or "Overdue by 2 h", measured from `now`. */
export function dueText(
  dueIso: string | null | undefined,
  now: number = Date.now()
): { text: string; overdue: boolean } | null {
  if (!dueIso) return null;
  const left = new Date(dueIso).getTime() - now;
  return left < 0
    ? { text: `Overdue by ${spanText(-left)}`, overdue: true }
    : { text: `Due in ${spanText(left)}`, overdue: false };
}

/** The author line on a team bubble: "Dr Ayesha Khan · Doctor". */
export function authorLine(m: CareMessage): string {
  if (!m.author) return "Care team";
  const name = m.author.name || "Care team";
  return m.author.role_label ? `${name} · ${m.author.role_label}` : name;
}

/** `CareMessage.HANDLED_CHOICES` on the server. */
const HANDLED_HOW: Record<string, string> = {
  reply: "Answered",
  marked: "Handled without a reply",
  task_completed: "Closed when its task was done",
  transferred: "Closed: she was transferred",
};

/** How an answered message of hers was closed, in words. */
export function handledLine(m: CareMessage): string | null {
  if (m.direction !== "from_patient" || !m.handled_at) return null;
  const who = m.handled_by?.name ? ` by ${m.handled_by.name}` : "";
  const how = HANDLED_HOW[m.handled_how ?? ""] ?? "Closed";
  return `${how}${who}${m.handled_note ? `: ${m.handled_note}` : ""}`;
}

/** "Messages from 3 women" style count for screen readers and chips. */
export const countText = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
