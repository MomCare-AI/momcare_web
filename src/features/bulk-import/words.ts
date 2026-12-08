import type {
  ImportJob,
  ImportKind,
  ImportRow,
  ImportStatus,
  RowStatus,
} from "./types";

export const KIND_OPTIONS: { value: ImportKind; label: string }[] = [
  { value: "staff", label: "Staff invitations" },
  { value: "patients", label: "Patients" },
];

export const KIND_LABEL: Record<ImportKind, string> = {
  staff: "Staff invitations",
  patients: "Patients",
};

/** The server's own words for each stage, with the badge it wears here. */
export const STATUS: Record<ImportStatus, { label: string; badge: string }> = {
  validated: {
    label: "Checked: ready to run",
    badge: "mc-badge mc-badge-info",
  },
  invalid: { label: "Checked: has errors", badge: "mc-badge mc-badge-high" },
  completed: { label: "Imported", badge: "mc-badge mc-badge-stable" },
  completed_with_errors: {
    label: "Imported with errors",
    badge: "mc-badge mc-badge-medium",
  },
};

export const ROW_STATUS: Record<RowStatus, { label: string; badge: string }> = {
  ok: { label: "No problem", badge: "mc-badge mc-badge-stable" },
  error: { label: "Needs fixing", badge: "mc-badge mc-badge-high" },
  created: { label: "Created", badge: "mc-badge mc-badge-stable" },
  failed: { label: "Not imported", badge: "mc-badge mc-badge-high" },
};

export const FEATURE_OFF_TITLE = "Bulk onboarding is switched off";
export const FEATURE_OFF_TEXT =
  "Bulk onboarding is switched off for this hospital. Ask your platform administrator if this is not expected.";

export const isFeatureOff = (e: unknown) =>
  typeof e === "object" &&
  e !== null &&
  (e as { code?: string }).code === "feature_disabled";

/** "1 MB", "512 KB": the limit as a person says it. */
export function sizeText(bytes: number): string {
  if (bytes >= 1024 * 1024)
    return `${Math.round((bytes / (1024 * 1024)) * 10) / 10} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** The file's own problem, said before it is sent: the server checks the same things again. */
export function fileProblem(
  file: { name: string; size: number } | null,
  maxBytes: number
): string | null {
  if (!file) return "Choose the CSV file.";
  if (!/\.csv$/i.test(file.name))
    return "The file must be a CSV file (its name ends in .csv).";
  if (file.size === 0) return "The file is empty.";
  if (file.size > maxBytes)
    return `The file is larger than ${sizeText(maxBytes)}; split it into smaller files.`;
  return null;
}

/** The rows that need attention: a row the check refused, or one the run could not save. */
export const problemRows = (rows: ImportRow[]): ImportRow[] =>
  rows.filter((r) => r.status === "error" || r.status === "failed");

/** One line per message: the column a person fixes, then what is wrong with it. `row` means the row as a whole. */
export function rowLines(row: ImportRow): string[] {
  const lines: string[] = [];
  for (const [column, messages] of Object.entries(row.errors ?? {})) {
    for (const message of messages)
      lines.push(
        column === "row" || column === "" ? message : `${column}: ${message}`
      );
  }
  return lines;
}

/** Whether a staff invitation reached her colleague's inbox. The account exists either way. */
export function emailText(status: ImportRow["email_status"]): string | null {
  switch (status) {
    case "sent":
      return "Invitation sent.";
    case "queued":
      return "Invitation queued to be sent.";
    case "failed":
      return "The account was made, but the invitation email did not go out. Resend it from the staff list.";
    default:
      return null;
  }
}

const rows = (n: number) => `${n} ${n === 1 ? "row" : "rows"}`;

/** What happened, in one sentence, for the stage the job is at. */
export function countsText(job: ImportJob): string {
  if (job.ran_at) {
    const made = job.kind === "staff" ? "invited" : "registered";
    return job.failed_count > 0
      ? `${rows(job.row_count)}: ${job.created_count} ${made}, ${job.failed_count} not imported.`
      : `${rows(job.row_count)}: all ${made}.`;
  }
  return job.error_count > 0
    ? `${rows(job.row_count)}: ${job.valid_count} without a problem, ${job.error_count} to fix.`
    : `${rows(job.row_count)}: every one without a problem.`;
}

/** The question before a run: what it will do, and what it will not. */
export function runQuestion(job: ImportJob): string {
  const n = job.valid_count;
  if (job.kind === "staff") {
    return `Invite ${n} ${n === 1 ? "person" : "people"} now? Each gets an email with a link to set their own password. Nobody is given a password.`;
  }
  return `Register ${n} ${n === 1 ? "patient" : "patients"} now? Each is added to your patient list, one by one. Consents are not part of the file: record each woman's consent with her.`;
}

/** The checked file is kept for a day; after that it has to be uploaded again. */
export function fileExpired(job: ImportJob, now: number = Date.now()): boolean {
  return (
    job.file_expires_at !== null &&
    new Date(job.file_expires_at).getTime() <= now
  );
}
