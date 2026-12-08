/** What a file holds: people to invite as staff, or women to register as patients. */
export type ImportKind = "staff" | "patients";

/** checked clean → ready to run · checked with errors · ran · ran and some rows were refused. */
export type ImportStatus =
  "validated" | "invalid" | "completed" | "completed_with_errors";

/** `ok`/`error` come from the check, `created`/`failed` from the run. */
export type RowStatus = "ok" | "error" | "created" | "failed";

/** One row of the file: its line number, how it fared, and the message per column. Never a value from the file. */
export interface ImportRow {
  row: number;
  status: RowStatus;
  errors: Record<string, string[]>;
  /** Staff rows that ran: whether the invitation email went out. */
  email_status?: "sent" | "queued" | "failed";
}

export interface ImportJob {
  id: string;
  kind: ImportKind;
  status: ImportStatus;
  status_label: string;
  original_filename: string;
  row_count: number;
  valid_count: number;
  error_count: number;
  created_count: number;
  failed_count: number;
  can_run: boolean;
  /** The uploaded file is kept for a day; after that it must be uploaded again. */
  file_expires_at: string | null;
  created_at: string;
  ran_at: string | null;
  /** The newest stage: the run once it has happened, else the check. */
  report: { stage: "dry_run" | "run"; rows: ImportRow[] };
  /** The check's rows, once the job has run. */
  dry_run_report: ImportRow[] | null;
}

export interface TemplateColumn {
  name: string;
  required: boolean;
  description: string;
}

export interface ImportTemplates {
  kinds: { kind: ImportKind; label: string; columns: TemplateColumn[] }[];
  limits: {
    max_bytes: number;
    max_rows: number;
    encoding: string;
    list_separator: string;
    strict_onboarding: boolean;
  };
  notes: string[];
}
