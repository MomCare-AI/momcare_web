/**
 * Platform content the console can override (`/api/platform-admin/content/…`):
 * email wording, tips, weekly content, consent texts, danger-sign wording and
 * crisis helplines. The code's own text always stays; a published version
 * only overrides it while it passes its kind's checks.
 */
export type VersionStatus =
  "draft" | "submitted" | "approved" | "rejected" | "published" | "retired";

/** The fields of one version: text, whole numbers, true/false, dates, or helpline lines. */
export type Payload = Record<string, unknown>;

export interface ContentKind {
  type: string;
  label: string;
  description: string;
  fields: string[];
  locked_fields: string[];
  languages: string[];
  /** A key with no built-in text may be created (a new tip, a country's helplines). */
  new_keys: boolean;
  /** Consent texts: every published version stays published. */
  multiple_published: boolean;
  retirable: boolean;
  has_audio: boolean;
  versions: Record<VersionStatus, number>;
}

export interface PublishedRef {
  id: string;
  number: number;
  published_at: string | null;
}

export interface ContentKeyRow {
  key: string;
  label: string;
  has_default: boolean;
  /** An email that is never overridable (alerts, family, ops). `label` says why. */
  locked?: boolean;
  /** Emails: the `{name}` slots allowed, and the ones that must appear. */
  placeholders?: Record<string, string>;
  required_placeholders?: string[];
  published_version: PublishedRef | null;
  drafts: number;
  awaiting_approval: number;
  approved: number;
}

export interface ContentKeys {
  type: string;
  label: string;
  count: number;
  results: ContentKeyRow[];
}

export type EffectiveSource = "published" | "default" | "none";

export interface ContentKeyDetail {
  type: string;
  key: string;
  /** The code's own text; null when the key has none. */
  default: Payload | null;
  /** What is served now. */
  effective: Payload | null;
  effective_source: EffectiveSource;
  published_version: PublishedRef | null;
  versions: Record<VersionStatus, number>;
  fields: string[];
  locked_fields: string[];
}

export interface VersionPerson {
  id: string;
  email: string;
  name: string;
}

export interface ContentVersion {
  id: string;
  type: string;
  key: string;
  number: number;
  status: VersionStatus;
  status_display: string;
  payload: Payload;
  note: string;
  rejection_reason: string;
  created_by: VersionPerson | null;
  created_at: string;
  updated_at: string;
  submitted_by: VersionPerson | null;
  submitted_at: string | null;
  approved_by: VersionPerson | null;
  approved_at: string | null;
  rejected_by: VersionPerson | null;
  rejected_at: string | null;
  published_by: VersionPerson | null;
  published_at: string | null;
  retired_by: VersionPerson | null;
  retired_at: string | null;
}

export interface ContentPreview {
  id: string;
  type: string;
  key: string;
  language: string | null;
  /** An email: `{subject, body, sample_context, placeholders, required_placeholders}`; others as her app receives them. */
  rendered: Record<string, unknown>;
}

export interface HelplineLine {
  name: string;
  number: string;
  hours: string;
  note: string;
}
