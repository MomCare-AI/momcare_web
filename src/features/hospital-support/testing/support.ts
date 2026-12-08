import type {
  Announcement,
  Ticket,
  TicketMessage,
} from "@/features/support/types";

/** The hospital's clock in the tests. */
export const ZONE = "Asia/Karachi";

const base = {
  category: "bug" as const,
  category_display: "Something is not working",
  priority: "normal" as const,
  priority_display: "Normal",
  status: "open" as const,
  status_display: "Open",
  requester: { name: "Dr Hina Malik", email: "hina@hospital.org", is_me: true },
  tenant: { kind: "hospital" as const, name: "City Hospital" },
  assigned: false,
  created_at: "2026-12-07T06:00:00Z",
  updated_at: "2026-12-07T06:00:00Z",
  last_message_at: "2026-12-07T06:00:00Z",
  resolved_at: null,
  closed_at: null,
  notice: "Please do not write patient details in a request.",
};

export const OPEN: Ticket = {
  ...base,
  id: "t1",
  reference: "SUP-0001",
  subject: "Alert emails are late",
};

export const URGENT: Ticket = {
  ...base,
  id: "t2",
  reference: "SUP-0002",
  subject: "Cannot sign in",
  category: "account",
  category_display: "Account or sign-in",
  priority: "urgent",
  priority_display: "Urgent",
  status: "waiting_on_customer",
  status_display: "Waiting for you",
  requester: { name: "Sana Iqbal", email: "sana@hospital.org", is_me: false },
};

export const CLOSED: Ticket = {
  ...base,
  id: "t3",
  reference: "SUP-0003",
  subject: "Invoice question",
  category: "billing",
  category_display: "Billing",
  status: "closed",
  status_display: "Closed",
  closed_at: "2026-12-07T09:00:00Z",
};

export const MINE: TicketMessage = {
  id: "m1",
  from_platform: false,
  author_name: "Dr Hina Malik",
  body: "Alert emails arrive ten minutes late.",
  redacted: false,
  created_at: "2026-12-07T06:00:00Z",
};

export const TEAM: TicketMessage = {
  id: "m2",
  from_platform: true,
  author_name: "MomCare support",
  body: "We are looking into it.",
  redacted: false,
  created_at: "2026-12-07T07:30:00Z",
};

export const REMOVED: TicketMessage = {
  id: "m3",
  from_platform: false,
  author_name: "Dr Hina Malik",
  body: "",
  redacted: true,
  created_at: "2026-12-07T08:00:00Z",
};

/** One request with its thread, as the one-request call sends it. */
export const withThread = (t: Ticket, messages: TicketMessage[]): Ticket => ({
  ...t,
  messages,
});

export const NOTICE: Announcement = {
  id: "a1",
  title: "Planned maintenance",
  body: "The portal will be read-only for an hour.",
  severity: "maintenance",
  severity_display: "Planned maintenance",
  starts_at: "2026-12-12T01:00:00Z",
  ends_at: "2026-12-12T02:00:00Z",
  published_at: "2026-12-08T00:00:00Z",
};

export const INFO: Announcement = {
  ...NOTICE,
  id: "a2",
  title: "New report",
  body: "Impact reports can now be saved as PDF.",
  severity: "info",
  severity_display: "Information",
  starts_at: null,
  ends_at: null,
};

export const WARNING: Announcement = {
  ...NOTICE,
  id: "a3",
  title: "Slow sync",
  body: "Some bands sync slowly today.",
  severity: "warning",
  severity_display: "Warning",
  starts_at: null,
  ends_at: null,
};
