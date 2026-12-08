/**
 * Replies written to match the console announcement serializer
 * (backend `core/support/api/console_views.py::console_announcement`). They
 * prove the portal's own handling only, never that the live API behaves this way.
 */
import type { Announcement } from "@/features/platform-admin/announcements/types";

const ADMIN = { id: "pa1", email: "root@momcare.test", name: "Root Admin" };

export const DRAFT: Announcement = {
  id: "a1",
  title: "Planned maintenance on Sunday",
  body: "MomCare will be unavailable for 15 minutes on Sunday at 02:00.",
  severity: "maintenance",
  audience_portals: ["hospital", "ngo"],
  audience_roles: [],
  organization_ids: [],
  ngo_ids: [],
  starts_at: null,
  ends_at: null,
  status: "draft",
  status_display: "Draft",
  created_by: ADMIN,
  created_at: "2026-12-06T09:00:00Z",
  updated_at: "2026-12-06T09:00:00Z",
  published_by: null,
  published_at: null,
  withdrawn_by: null,
  withdrawn_at: null,
  withdraw_reason: "",
};

export const PUBLISHED: Announcement = {
  ...DRAFT,
  id: "a2",
  title: "New nutrition log",
  severity: "info",
  audience_portals: ["patient_app"],
  audience_roles: ["patient"],
  organization_ids: ["h1", "h2"],
  status: "published",
  status_display: "Published",
  published_by: ADMIN,
  published_at: "2026-12-07T08:00:00Z",
  dismissed_count: 3,
};

export const WITHDRAWN: Announcement = {
  ...PUBLISHED,
  id: "a3",
  title: "Old notice",
  status: "withdrawn",
  status_display: "Withdrawn",
  withdrawn_by: ADMIN,
  withdrawn_at: "2026-12-07T12:00:00Z",
  withdraw_reason: "Maintenance finished early.",
};
