import type { ImportJob, ImportTemplates } from "../types";

export const ZONE = "Asia/Karachi";

/** What the server sends for the two kinds, its limits and its standing notes (checked against the backend's views). */
export const TEMPLATES: ImportTemplates = {
  kinds: [
    {
      kind: "staff",
      label: "Staff invitations",
      columns: [
        {
          name: "email",
          required: true,
          description:
            "Their work email: the invitation goes there, and it is their sign-in.",
        },
        { name: "first_name", required: false, description: "First name." },
        {
          name: "role_code",
          required: true,
          description: "provider, nurse, care_manager or hospital_admin.",
        },
        {
          name: "locations",
          required: false,
          description:
            "Branch names (or ids) separated by ';'. Required for provider, nurse and care_manager.",
        },
      ],
    },
    {
      kind: "patients",
      label: "Patients",
      columns: [
        { name: "first_name", required: true, description: "First name." },
        {
          name: "mrn",
          required: false,
          description:
            "Your hospital's record number (unique at your hospital).",
        },
        {
          name: "country_code",
          required: true,
          description: "ISO 3166-1 alpha-2, e.g. PK.",
        },
      ],
    },
  ],
  limits: {
    max_bytes: 1048576,
    max_rows: 200,
    encoding: "UTF-8 (a byte-order mark is fine)",
    list_separator: ";",
    strict_onboarding: true,
  },
  notes: [
    "Every upload is checked first (a dry run): nothing is created until you run a file with no errors.",
    "Consents cannot be imported: each woman's consent is recorded with her, purpose by purpose.",
    "Staff are invited by email to set their own password; nobody is given one.",
  ],
};

const base: ImportJob = {
  id: "j1",
  kind: "staff",
  status: "validated",
  status_label: "Checked: ready to run",
  original_filename: "new-staff.csv",
  row_count: 3,
  valid_count: 3,
  error_count: 0,
  created_count: 0,
  failed_count: 0,
  can_run: true,
  // Far enough away that the file is never expired while a test runs.
  file_expires_at: "2099-01-01T00:00:00Z",
  // 08:00 UTC is 13:00 in Karachi.
  created_at: "2026-12-08T08:00:00Z",
  ran_at: null,
  report: {
    stage: "dry_run",
    rows: [
      { row: 2, status: "ok", errors: {} },
      { row: 3, status: "ok", errors: {} },
      { row: 4, status: "ok", errors: {} },
    ],
  },
  dry_run_report: null,
};

/** A staff file with nothing wrong: ready to run. */
export const CLEAN: ImportJob = base;

/** A staff file with two bad rows: nothing may run. */
export const BAD: ImportJob = {
  ...base,
  id: "j2",
  status: "invalid",
  status_label: "Checked: has errors",
  original_filename: "bad-staff.csv",
  valid_count: 1,
  error_count: 2,
  can_run: false,
  report: {
    stage: "dry_run",
    rows: [
      { row: 2, status: "ok", errors: {} },
      {
        row: 3,
        status: "error",
        errors: {
          email: ["Enter a valid email address."],
          role_code: [
            "Choose one of: provider, nurse, care_manager, hospital_admin.",
          ],
        },
      },
      {
        row: 4,
        status: "error",
        errors: { row: ["This email already belongs to an account."] },
      },
    ],
  },
};

/** A staff file that ran: every account made, one invitation email did not go out. */
export const RAN_STAFF: ImportJob = {
  ...base,
  id: "j3",
  status: "completed",
  status_label: "Imported",
  original_filename: "ran-staff.csv",
  created_count: 3,
  can_run: false,
  // 09:00 UTC is 14:00 in Karachi.
  ran_at: "2026-12-08T09:00:00Z",
  report: {
    stage: "run",
    rows: [
      { row: 2, status: "created", errors: {}, email_status: "sent" },
      { row: 3, status: "created", errors: {}, email_status: "queued" },
      { row: 4, status: "created", errors: {}, email_status: "failed" },
    ],
  },
  dry_run_report: base.report.rows,
};

/** A patient file that ran with one row refused at the run. */
export const RAN_PARTIAL: ImportJob = {
  ...base,
  id: "j4",
  kind: "patients",
  status: "completed_with_errors",
  status_label: "Imported with errors",
  original_filename: "patients.csv",
  row_count: 2,
  valid_count: 2,
  created_count: 1,
  failed_count: 1,
  can_run: false,
  ran_at: "2026-12-08T09:00:00Z",
  report: {
    stage: "run",
    rows: [
      { row: 2, status: "created", errors: {} },
      {
        row: 3,
        status: "failed",
        errors: {
          mrn: ["This record number is already in use at your hospital."],
        },
      },
    ],
  },
  dry_run_report: [
    { row: 2, status: "ok", errors: {} },
    { row: 3, status: "ok", errors: {} },
  ],
};

/** A clean file whose kept copy has gone: it has to be uploaded again. */
export const EXPIRED: ImportJob = {
  ...base,
  id: "j5",
  original_filename: "old.csv",
  file_expires_at: "2000-01-01T00:00:00Z",
};

/** A clean patient file, for the patient wording of the question. */
export const CLEAN_PATIENTS: ImportJob = {
  ...base,
  id: "j6",
  kind: "patients",
  original_filename: "women.csv",
  row_count: 1,
  valid_count: 1,
};
