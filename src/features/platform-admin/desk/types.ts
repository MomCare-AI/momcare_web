/**
 * The console's side of the support desk (`/api/platform-admin/support/…`).
 * Requests carry no patient information by design; a slip is redacted here.
 */
import type {
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "@/features/support/types";

export type { TicketCategory, TicketPriority, TicketStatus };
export { CATEGORIES, PRIORITIES } from "@/features/support/types";

export interface DeskPerson {
  id: string;
  email: string;
  name: string;
}

export interface DeskMessage {
  id: string;
  from_platform: boolean;
  /** A note only platform admins read; hidden from the requester. */
  is_internal: boolean;
  author: { id: string; name: string };
  body: string;
  created_at: string;
  redacted: boolean;
  redacted_at: string | null;
  redacted_by: DeskPerson | null;
  redaction_reason: string;
}

export interface DeskTicket {
  id: string;
  reference: string;
  subject: string;
  subject_redacted: boolean;
  category: TicketCategory;
  category_display: string;
  priority: TicketPriority;
  status: TicketStatus;
  status_display: string;
  requester: { id: string; name: string; email: string; role: string };
  tenant: {
    kind: "hospital" | "ngo";
    organization_id: string | null;
    ngo_id: string | null;
    name: string;
  };
  assigned_to: DeskPerson | null;
  created_at: string;
  updated_at: string;
  last_message_at: string;
  resolved_at: string | null;
  closed_at: string | null;
  /** Only on the one-request calls. */
  messages?: DeskMessage[];
}

export interface DeskFilters {
  /** Comma-separated statuses, "" = every one. */
  status: string;
  category: string;
  priority: string;
  /** "me", "none", an admin's id, or "". */
  assigned_to: string;
  q: string;
  page: number;
}

/** A platform admin's own notification about a request. */
export interface PlatformNotification {
  id: string;
  notification_type: string;
  message: string;
  target: { kind: string; id: string } | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}
