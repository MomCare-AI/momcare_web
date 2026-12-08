/**
 * Replies written to match the content console
 * (backend `core/content/api/views.py`, `core_kinds.py`). They prove the
 * portal's own handling only, never that the live API behaves this way.
 */
import type {
  ContentKeyDetail,
  ContentKeyRow,
  ContentKind,
  ContentVersion,
  VersionStatus,
} from "@/features/platform-admin/content/types";

const counts = (over: Partial<Record<VersionStatus, number>> = {}) => ({
  draft: 0,
  submitted: 0,
  approved: 0,
  rejected: 0,
  published: 0,
  retired: 0,
  ...over,
});

export const KIND_EMAIL: ContentKind = {
  type: "email_template",
  label: "Email wording",
  description: "The wording of the emails MomCare sends.",
  fields: ["subject", "body"],
  locked_fields: [],
  languages: ["en"],
  new_keys: false,
  multiple_published: false,
  retirable: true,
  has_audio: false,
  versions: counts({ draft: 1, published: 1 }),
};

export const KIND_TIP: ContentKind = {
  type: "tip",
  label: "Pregnancy tips",
  description: "Short sourced tips shown by week.",
  fields: [
    "week_from",
    "week_to",
    "title_en",
    "title_ur",
    "body_en",
    "body_ur",
    "source_name",
    "source_url",
    "order",
    "active",
  ],
  locked_fields: [],
  languages: ["en", "ur"],
  new_keys: true,
  multiple_published: false,
  retirable: true,
  has_audio: false,
  versions: counts(),
};

export const KIND_WEEKLY: ContentKind = {
  type: "weekly_content",
  label: "Weekly content",
  description: "What she reads each week.",
  fields: [
    "title_en",
    "title_ur",
    "body_en",
    "body_ur",
    "source_name",
    "source_url",
    "audio_ur",
  ],
  locked_fields: [],
  languages: ["en", "ur"],
  new_keys: false,
  multiple_published: false,
  retirable: true,
  has_audio: true,
  versions: counts(),
};

export const KIND_CONSENT: ContentKind = {
  type: "consent_text",
  label: "Consent texts",
  description: "The wording a woman agrees to.",
  fields: ["version", "title_en", "title_ur", "text_en", "text_ur"],
  locked_fields: [],
  languages: ["en", "ur"],
  new_keys: false,
  multiple_published: true,
  retirable: false,
  has_audio: false,
  versions: counts({ published: 2 }),
};

export const KIND_DANGER: ContentKind = {
  type: "danger_sign_text",
  label: "Danger-sign wording",
  description: "How a danger sign is worded for her.",
  fields: ["label_en", "label_ur", "text_en", "text_ur"],
  locked_fields: ["code", "severity", "source", "phases"],
  languages: ["en", "ur"],
  new_keys: false,
  multiple_published: false,
  retirable: true,
  has_audio: false,
  versions: counts(),
};

export const KIND_HELPLINE: ContentKind = {
  type: "crisis_helpline",
  label: "Crisis helplines",
  description: "A country's helplines, shown after a self-harm answer.",
  fields: [
    "text_en",
    "text_ur",
    "lines",
    "source_name",
    "source_url",
    "verified_on",
  ],
  locked_fields: [],
  languages: ["en", "ur"],
  new_keys: true,
  multiple_published: false,
  retirable: true,
  has_audio: false,
  versions: counts(),
};

export const KINDS = [
  KIND_EMAIL,
  KIND_TIP,
  KIND_WEEKLY,
  KIND_CONSENT,
  KIND_DANGER,
  KIND_HELPLINE,
];

export const EMAIL_KEY: ContentKeyRow = {
  key: "staff_invitation",
  label: "Staff invitation",
  has_default: true,
  locked: false,
  placeholders: {
    first_name: "her first name",
    hospital_name: "the hospital",
    link: "the one-time link",
  },
  required_placeholders: ["link"],
  published_version: {
    id: "v-live",
    number: 2,
    published_at: "2026-12-05T08:00:00Z",
  },
  drafts: 1,
  awaiting_approval: 0,
  approved: 0,
};

export const EMAIL_KEY_LOCKED: ContentKeyRow = {
  key: "alert_high",
  label: "Safety emails are fixed wording.",
  has_default: false,
  locked: true,
  published_version: null,
  drafts: 0,
  awaiting_approval: 0,
  approved: 0,
};

export const EMAIL_DEFAULT = {
  subject: "Your MomCare account is ready",
  body: "Hello {first_name},\n\nChoose your password here: {link}",
};

export const DETAIL_EMAIL: ContentKeyDetail = {
  type: "email_template",
  key: "staff_invitation",
  default: EMAIL_DEFAULT,
  effective: EMAIL_DEFAULT,
  effective_source: "default",
  published_version: null,
  versions: counts(),
  fields: ["subject", "body"],
  locked_fields: [],
};

const person = { id: "pa1", email: "root@momcare.test", name: "Root Admin" };

export const version = (
  over: Partial<ContentVersion> &
    Pick<ContentVersion, "id" | "number" | "status">
): ContentVersion => ({
  type: "email_template",
  key: "staff_invitation",
  status_display: over.status.charAt(0).toUpperCase() + over.status.slice(1),
  payload: EMAIL_DEFAULT,
  note: "",
  rejection_reason: "",
  created_by: person,
  created_at: "2026-12-04T09:00:00Z",
  updated_at: "2026-12-04T09:00:00Z",
  submitted_by: null,
  submitted_at: null,
  approved_by: null,
  approved_at: null,
  rejected_by: null,
  rejected_at: null,
  published_by: null,
  published_at: null,
  retired_by: null,
  retired_at: null,
  ...over,
});
