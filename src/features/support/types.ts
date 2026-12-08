/** Shapes the support-desk and announcement endpoints send (checked against `core/support/api/views.py`). */

export type TicketStatus =
  | "open"
  | "waiting_on_customer"
  | "waiting_on_platform"
  | "resolved"
  | "closed";
export type TicketCategory =
  | "account"
  | "billing"
  | "bug"
  | "data_correction"
  | "feature_request"
  | "other";
export type TicketPriority = "low" | "normal" | "high" | "urgent";

export const CATEGORIES: { value: TicketCategory; label: string }[] = [
  { value: "account", label: "Account or sign-in" },
  { value: "billing", label: "Billing" },
  { value: "bug", label: "Something is not working" },
  { value: "data_correction", label: "Data correction" },
  { value: "feature_request", label: "Feature request" },
  { value: "other", label: "Other" },
];

export const PRIORITIES: { value: TicketPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

export interface TicketMessage {
  id: string;
  from_platform: boolean;
  author_name: string;
  body: string;
  /** The MomCare team removed the text; the row stays. */
  redacted: boolean;
  created_at: string;
}

export interface Ticket {
  id: string;
  reference: string;
  subject: string;
  category: TicketCategory;
  category_display: string;
  priority: TicketPriority;
  priority_display: string;
  status: TicketStatus;
  status_display: string;
  requester: { name: string; email: string; is_me: boolean };
  tenant: { kind: "hospital" | "ngo"; name: string };
  assigned: boolean;
  created_at: string;
  updated_at: string;
  last_message_at: string;
  resolved_at: string | null;
  closed_at: string | null;
  notice: string;
  /** Only on the one-ticket calls. */
  messages?: TicketMessage[];
}

export interface TicketInput {
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  body: string;
  /** The requester's own confirmation, on every new request. */
  confirm_no_patient_details: true;
}

export interface TicketFilters {
  /** "active" = open or waiting, "ended" = resolved or closed, "" = all. */
  state: "" | "active" | "ended";
  mine: boolean;
}

export interface TicketList {
  tickets: Ticket[];
  /** The server's plain-words reminder: no patient details in a request. */
  notice: string;
}

export type AnnouncementSeverity = "info" | "warning" | "maintenance";

export interface Announcement {
  id: string;
  title: string;
  body: string;
  severity: AnnouncementSeverity;
  severity_display: string;
  starts_at: string | null;
  ends_at: string | null;
  published_at: string | null;
}
