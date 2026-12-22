import type { TicketPriority, TicketStatus } from "./types";

/**
 * A request's status in the console's own words. The server's `status_display`
 * is written for the requester ("Waiting on you" means them), so it reads the
 * wrong way round here.
 */
export const STATUS_LABEL: Record<TicketStatus, string> = {
  open: "Open",
  waiting_on_customer: "Waiting on the requester",
  waiting_on_platform: "Waiting on us",
  resolved: "Resolved",
  closed: "Closed",
};

/** The badge colour for a request's status. */
export const STATUS_BADGE: Record<TicketStatus, string> = {
  open: "mc-badge mc-badge-high",
  waiting_on_platform: "mc-badge mc-badge-medium",
  waiting_on_customer: "mc-badge mc-badge-neutral",
  resolved: "mc-badge mc-badge-stable",
  closed: "mc-badge mc-badge-neutral",
};

export const PRIORITY_BADGE: Record<TicketPriority, string> = {
  urgent: "mc-badge mc-badge-high",
  high: "mc-badge mc-badge-medium",
  normal: "mc-badge mc-badge-neutral",
  low: "mc-badge mc-badge-neutral",
};

export const PRIORITY_LABEL: Record<TicketPriority, string> = {
  urgent: "Urgent",
  high: "High",
  normal: "Normal",
  low: "Low",
};

/** What a platform admin may set a request to by hand. */
export const STATUS_CHOICES: { value: TicketStatus; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "waiting_on_customer", label: "Waiting on the requester" },
  { value: "waiting_on_platform", label: "Waiting on us" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed (cannot be reopened)" },
];

/** "hospital_admin" -> "Hospital admin". */
export const roleWords = (code: string) =>
  code ? code.charAt(0).toUpperCase() + code.slice(1).replace(/_/g, " ") : "—";
