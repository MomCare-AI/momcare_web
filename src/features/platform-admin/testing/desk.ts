/**
 * Replies written to match the console support serializers
 * (backend `core/support/api/console_views.py`). They prove the portal's own
 * handling only, never that the live API behaves this way.
 */
import type {
  DeskMessage,
  DeskTicket,
  PlatformNotification,
} from "@/features/platform-admin/desk/types";

export const ADMIN_ME = {
  id: "pa1",
  email: "root@momcare.test",
  name: "Root Admin",
};

export const MSG_REQUESTER: DeskMessage = {
  id: "msg1",
  from_platform: false,
  is_internal: false,
  author: { id: "u1", name: "Sara Noor" },
  body: "Our report export keeps failing since this morning.",
  created_at: "2026-12-07T09:00:00Z",
  redacted: false,
  redacted_at: null,
  redacted_by: null,
  redaction_reason: "",
};

export const MSG_NOTE: DeskMessage = {
  id: "msg2",
  from_platform: true,
  is_internal: true,
  author: { id: "pa1", name: "Root Admin" },
  body: "Export worker restarted at 10:05.",
  created_at: "2026-12-07T10:06:00Z",
  redacted: false,
  redacted_at: null,
  redacted_by: null,
  redaction_reason: "",
};

export const MSG_REDACTED: DeskMessage = {
  ...MSG_REQUESTER,
  id: "msg3",
  body: "[removed]",
  redacted: true,
  redacted_at: "2026-12-07T11:00:00Z",
  redacted_by: ADMIN_ME,
  redaction_reason: "Contained a patient's name.",
};

export const TICKET: DeskTicket = {
  id: "t1",
  reference: "MC-SUP-00042",
  subject: "Report export fails",
  subject_redacted: false,
  category: "bug",
  category_display: "Something is not working",
  priority: "high",
  status: "waiting_on_platform",
  status_display: "Waiting on MomCare",
  requester: {
    id: "u1",
    name: "Sara Noor",
    email: "sara@noor.example",
    role: "hospital_admin",
  },
  tenant: {
    kind: "hospital",
    organization_id: "h1",
    ngo_id: null,
    name: "Noor Mother & Child Hospital",
  },
  assigned_to: null,
  created_at: "2026-12-07T09:00:00Z",
  updated_at: "2026-12-07T10:06:00Z",
  last_message_at: "2026-12-07T10:06:00Z",
  resolved_at: null,
  closed_at: null,
};

export const TICKET_NGO: DeskTicket = {
  ...TICKET,
  id: "t2",
  reference: "MC-SUP-00043",
  subject: "Add a second coordinator",
  category: "account",
  category_display: "Account or sign-in",
  priority: "normal",
  status: "waiting_on_customer",
  status_display: "Waiting on you",
  requester: {
    id: "u2",
    name: "Bilal Ahmed",
    email: "bilal@helpers.example",
    role: "ngo_admin",
  },
  tenant: {
    kind: "ngo",
    organization_id: null,
    ngo_id: "n1",
    name: "Helping Hands NGO",
  },
  assigned_to: ADMIN_ME,
};

export const TICKET_FULL: DeskTicket = {
  ...TICKET,
  messages: [MSG_REQUESTER, MSG_NOTE],
};

export const NOTIFICATION: PlatformNotification = {
  id: "pn1",
  notification_type: "support_ticket_created",
  message:
    "New support request MC-SUP-00042 from Noor Mother & Child Hospital (Something is not working).",
  target: { kind: "support_ticket", id: "t1" },
  is_read: false,
  read_at: null,
  created_at: "2026-12-07T09:00:00Z",
};
