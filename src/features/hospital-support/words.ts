import type {
  AnnouncementSeverity,
  TicketMessage,
  TicketPriority,
  TicketStatus,
} from "@/features/support/types";
import { todayIn } from "@/shared/lib/zoned";

export const SUBJECT_MAX = 150;
export const BODY_MAX = 5000;

export const STATUS_BADGE: Record<TicketStatus, string> = {
  open: "mc-badge-info",
  waiting_on_customer: "mc-badge-medium",
  waiting_on_platform: "mc-badge-info",
  resolved: "mc-badge-stable",
  closed: "mc-badge-neutral",
};

export const PRIORITY_BADGE: Record<TicketPriority, string> = {
  low: "mc-badge-neutral",
  normal: "mc-badge-neutral",
  high: "mc-badge-medium",
  urgent: "mc-badge-high",
};

export const SEVERITY_ALERT: Record<AnnouncementSeverity, string> = {
  info: "mc-alert-notice",
  maintenance: "mc-alert-notice",
  warning: "mc-alert-error",
};

export const STATE_FILTERS = [
  { value: "active", label: "Open" },
  { value: "ended", label: "Finished" },
  { value: "", label: "All" },
] as const;

/** Where a request stands, said to the person who opened it. */
export const STATUS_SAID: Record<TicketStatus, string> = {
  open: "Sent. The MomCare team has not answered yet.",
  waiting_on_platform: "With the MomCare team. Their answer appears here.",
  waiting_on_customer: "The MomCare team answered and is waiting for you.",
  resolved: "Marked as resolved. Write a message to open it again.",
  closed: "This request is closed. Open a new one if you need more help.",
};

export interface MessageGroup {
  /** The first message's instant: what the day line is written from. */
  day: string;
  messages: TicketMessage[];
}

/** Messages under the day they were written, on the hospital's own calendar. */
export function byDay(
  messages: TicketMessage[],
  zone: string | null
): MessageGroup[] {
  const groups: (MessageGroup & { key: string })[] = [];
  for (const m of messages) {
    const key = todayIn(zone, new Date(m.created_at).getTime());
    const last = groups[groups.length - 1];
    if (last?.key === key) last.messages.push(m);
    else groups.push({ key, day: m.created_at, messages: [m] });
  }
  return groups.map(({ day, messages: list }) => ({ day, messages: list }));
}

export interface TicketForm {
  subject: string;
  category: string;
  priority: string;
  body: string;
  confirmed: boolean;
}

export const emptyTicket = (): TicketForm => ({
  subject: "",
  category: "other",
  priority: "normal",
  body: "",
  confirmed: false,
});

/** The first problem with a new request, or null. The confirmation is the server's own rule too. */
export function ticketProblem(f: TicketForm): string | null {
  if (!f.subject.trim()) return "Write a one-line subject.";
  if (f.subject.trim().length > SUBJECT_MAX)
    return `The subject is at most ${SUBJECT_MAX} characters.`;
  if (!f.body.trim()) return "Tell us what happened.";
  if (f.body.trim().length > BODY_MAX)
    return `The message is at most ${BODY_MAX} characters.`;
  if (!f.confirmed) return "Confirm that the request has no patient details.";
  return null;
}

export function buildTicket(f: TicketForm) {
  return {
    subject: f.subject.trim(),
    category: f.category as never,
    priority: f.priority as never,
    body: f.body.trim(),
    confirm_no_patient_details: true as const,
  };
}

export function replyProblem(body: string): string | null {
  if (!body.trim()) return "Write a message first.";
  if (body.trim().length > BODY_MAX)
    return `The message is at most ${BODY_MAX} characters.`;
  return null;
}

/** The window of a maintenance notice, in the hospital's own clock. */
export const REMOVED_TEXT = "The MomCare team removed this text.";
