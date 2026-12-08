import { describe, expect, it } from "vitest";

import {
  BAD,
  CLEAN,
  CLEAN_PATIENTS,
  EXPIRED,
  RAN_PARTIAL,
  RAN_STAFF,
} from "./testing/bulkImport";
import {
  KIND_LABEL,
  KIND_OPTIONS,
  ROW_STATUS,
  STATUS,
  countsText,
  emailText,
  fileExpired,
  fileProblem,
  isFeatureOff,
  problemRows,
  rowLines,
  runQuestion,
  sizeText,
} from "./words";

const MAX = 1024 * 1024;
const csv = (over: Partial<{ name: string; size: number }> = {}) => ({
  name: "staff.csv",
  size: 500,
  ...over,
});

describe("the size of a file in words", () => {
  it("says megabytes from one up, with one decimal at most", () => {
    expect(sizeText(1024 * 1024)).toBe("1 MB");
    expect(sizeText(1536 * 1024)).toBe("1.5 MB");
    expect(sizeText(2 * 1024 * 1024)).toBe("2 MB");
  });

  it("says kilobytes below that, and never zero", () => {
    expect(sizeText(512 * 1024)).toBe("512 KB");
    expect(sizeText(1024 * 1024 - 1)).toBe("1024 KB");
    expect(sizeText(10)).toBe("1 KB");
  });
});

describe("a file's own problem, before it is sent", () => {
  it("asks for a file when none is chosen", () => {
    expect(fileProblem(null, MAX)).toBe("Choose the CSV file.");
  });

  it("accepts a CSV of any capitalisation", () => {
    expect(fileProblem(csv(), MAX)).toBeNull();
    expect(fileProblem(csv({ name: "STAFF.CSV" }), MAX)).toBeNull();
  });

  it("refuses a file that is not a CSV, even one with csv in its name", () => {
    expect(fileProblem(csv({ name: "staff.xlsx" }), MAX)).toBe(
      "The file must be a CSV file (its name ends in .csv)."
    );
    expect(fileProblem(csv({ name: "staff.csv.txt" }), MAX)).toBe(
      "The file must be a CSV file (its name ends in .csv)."
    );
    expect(fileProblem(csv({ name: "csv" }), MAX)).toBe(
      "The file must be a CSV file (its name ends in .csv)."
    );
  });

  it("refuses an empty file", () => {
    expect(fileProblem(csv({ size: 0 }), MAX)).toBe("The file is empty.");
  });

  it("refuses a file over the limit, and accepts one exactly at it", () => {
    expect(fileProblem(csv({ size: MAX }), MAX)).toBeNull();
    expect(fileProblem(csv({ size: MAX + 1 }), MAX)).toBe(
      "The file is larger than 1 MB; split it into smaller files."
    );
  });

  it("says the limit the server sent, not a fixed one", () => {
    expect(fileProblem(csv({ size: 600 * 1024 }), 512 * 1024)).toBe(
      "The file is larger than 512 KB; split it into smaller files."
    );
  });
});

describe("the rows that need attention", () => {
  it("keeps the rows the check refused and the rows the run could not save, in order", () => {
    expect(problemRows(BAD.report.rows).map((r) => r.row)).toEqual([3, 4]);
    expect(problemRows(RAN_PARTIAL.report.rows).map((r) => r.row)).toEqual([3]);
  });

  it("keeps none from a clean file or a clean run", () => {
    expect(problemRows(CLEAN.report.rows)).toEqual([]);
    expect(problemRows(RAN_STAFF.report.rows)).toEqual([]);
  });
});

describe("one line per message", () => {
  it("names the column, then what is wrong with it", () => {
    expect(rowLines(BAD.report.rows[1])).toEqual([
      "email: Enter a valid email address.",
      "role_code: Choose one of: provider, nurse, care_manager, hospital_admin.",
    ]);
  });

  it("says a message about the whole row without a column name", () => {
    expect(rowLines(BAD.report.rows[2])).toEqual([
      "This email already belongs to an account.",
    ]);
  });

  it("gives every message of a column, and none for a row with no errors", () => {
    expect(
      rowLines({
        row: 5,
        status: "error",
        errors: { phone: ["Too short.", "Digits only."] },
      })
    ).toEqual(["phone: Too short.", "phone: Digits only."]);
    expect(rowLines(CLEAN.report.rows[0])).toEqual([]);
  });
});

describe("whether a staff invitation went out", () => {
  it("says sent, queued and failed in plain words, the failure with what to do", () => {
    expect(emailText("sent")).toBe("Invitation sent.");
    expect(emailText("queued")).toBe("Invitation queued to be sent.");
    expect(emailText("failed")).toBe(
      "The account was made, but the invitation email did not go out. Resend it from the staff list."
    );
  });

  it("says nothing for a row that sent no invitation", () => {
    expect(emailText(undefined)).toBeNull();
  });
});

describe("what happened, in one sentence", () => {
  it("counts a clean check, and a check with errors", () => {
    expect(countsText(CLEAN)).toBe("3 rows: every one without a problem.");
    expect(countsText(BAD)).toBe("3 rows: 1 without a problem, 2 to fix.");
    expect(countsText({ ...CLEAN, row_count: 1, valid_count: 1 })).toBe(
      "1 row: every one without a problem."
    );
  });

  it("counts a run: staff are invited, patients registered, refusals counted apart", () => {
    expect(countsText(RAN_STAFF)).toBe("3 rows: all invited.");
    expect(countsText(RAN_PARTIAL)).toBe(
      "2 rows: 1 registered, 1 not imported."
    );
  });

  it("reads the run, not the check, once it has run", () => {
    expect(countsText({ ...RAN_STAFF, error_count: 5 })).toBe(
      "3 rows: all invited."
    );
  });
});

describe("the question before a run", () => {
  it("tells staff they get a link and nobody is given a password", () => {
    expect(runQuestion(CLEAN)).toBe(
      "Invite 3 people now? Each gets an email with a link to set their own password. Nobody is given a password."
    );
    expect(runQuestion({ ...CLEAN, valid_count: 1 })).toBe(
      "Invite 1 person now? Each gets an email with a link to set their own password. Nobody is given a password."
    );
  });

  it("tells patients they are added one by one and that consent is not in the file", () => {
    expect(runQuestion(CLEAN_PATIENTS)).toBe(
      "Register 1 patient now? Each is added to your patient list, one by one. Consents are not part of the file: record each woman's consent with her."
    );
    expect(runQuestion({ ...CLEAN_PATIENTS, valid_count: 4 })).toContain(
      "Register 4 patients now?"
    );
  });
});

describe("the kept file", () => {
  const NOW = Date.UTC(2026, 11, 8, 10, 0);

  it("is expired once its time has passed, and not before", () => {
    expect(
      fileExpired({ ...CLEAN, file_expires_at: "2026-12-08T10:00:00Z" }, NOW)
    ).toBe(true);
    expect(
      fileExpired({ ...CLEAN, file_expires_at: "2026-12-08T10:00:01Z" }, NOW)
    ).toBe(false);
    expect(fileExpired(EXPIRED, NOW)).toBe(true);
  });

  it("is never expired when the server gave no time", () => {
    expect(fileExpired({ ...CLEAN, file_expires_at: null }, NOW)).toBe(false);
  });
});

describe("the labels", () => {
  it("has a word and a colour for every status, and the server's own words for the stages", () => {
    expect(STATUS.validated.label).toBe(CLEAN.status_label);
    expect(STATUS.invalid.label).toBe(BAD.status_label);
    expect(STATUS.completed.label).toBe(RAN_STAFF.status_label);
    expect(STATUS.completed_with_errors.label).toBe(RAN_PARTIAL.status_label);
    expect(STATUS.invalid.badge).toContain("mc-badge-high");
    expect(STATUS.completed.badge).toContain("mc-badge-stable");
    expect(ROW_STATUS.failed.badge).toContain("mc-badge-high");
    expect(ROW_STATUS.ok.label).toBe("No problem");
  });

  it("offers the two kinds, named the same everywhere", () => {
    expect(KIND_OPTIONS.map((o) => o.value)).toEqual(["staff", "patients"]);
    for (const o of KIND_OPTIONS) expect(KIND_LABEL[o.value]).toBe(o.label);
  });

  it("reads a switched-off feature from the server's code only", () => {
    expect(isFeatureOff({ code: "feature_disabled" })).toBe(true);
    expect(isFeatureOff({ code: "other" })).toBe(false);
    expect(isFeatureOff(new Error("feature_disabled"))).toBe(false);
    expect(isFeatureOff(null)).toBe(false);
  });
});
