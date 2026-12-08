/**
 * Compliance (`/api/platform-admin/{compliance/consents,retention,activity/export}/`):
 * consent counts (never whose), how long each kind of data is kept, and the activity log
 * as a file.
 */
export interface ConsentPurpose {
  purpose: string;
  label: string;
  granted: number;
  withdrawn: number;
  /** Platform scope only: answers given before she joined a hospital. Null for one hospital. */
  recorded_before_enrolment: number | null;
}

export interface ConsentCounts {
  scope: "platform" | "hospital";
  organization_id: string | null;
  purposes: ConsentPurpose[];
  notes: string[];
}

export type RetentionUnit = "days" | "hours" | null;

export interface RetentionRow {
  key: string;
  label: string;
  /** The fixed rule, or the plain-words rule for a period. */
  rule: string;
  unit: RetentionUnit;
  /** In force now; null for a rule that is not a period. */
  value: number | null;
  source: "console" | "environment" | "code" | null;
  default: number | null;
  editable: boolean;
  minimum: number | null;
  maximum: number | null;
  /** The command or task that applies it. */
  enforced_by: string;
}

export interface Retention {
  results: RetentionRow[];
  notes: string[];
}

export interface ActivityExport {
  rows: number;
  /** Cut at 50,000 rows: narrow the filter for more. */
  truncated: boolean;
  file_expires_at: string | null;
  download: {
    url: string;
    expires_in: number;
    mime_type: string;
    filename: string;
  };
}

export interface ActivityExportFilters {
  action?: string;
  target_type?: string;
  search?: string;
  since?: string;
  until?: string;
}
