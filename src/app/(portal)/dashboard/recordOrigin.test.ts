import { describe, expect, it } from "vitest";

import {
  isRecordPath,
  nextRecordOrigin,
  recordUrlFor,
  rememberRecordUrl,
} from "./recordOrigin";

const RECORD = "/dashboard/patients/abc";
const REPORT = "/dashboard/labs/r1";

describe("the record a page was opened from", () => {
  it("knows a record from the list and the enrolment form", () => {
    expect(isRecordPath(RECORD)).toBe(true);
    expect(isRecordPath("/dashboard/patients")).toBe(false);
    expect(isRecordPath("/dashboard/patients/new")).toBe(false);
  });

  it("is her record when a report is opened from it", () => {
    expect(nextRecordOrigin(RECORD, null, REPORT)).toBe(RECORD);
  });

  it("is nothing when the report is opened from the lab reports list", () => {
    expect(nextRecordOrigin("/dashboard/labs", null, REPORT)).toBeNull();
  });

  it("stays while moving from one such page to another", () => {
    expect(nextRecordOrigin(REPORT, RECORD, "/dashboard/messages/abc")).toBe(
      RECORD
    );
  });

  it("ends on a section's own page or on her record", () => {
    expect(nextRecordOrigin(REPORT, RECORD, "/dashboard/labs")).toBeNull();
    expect(nextRecordOrigin(REPORT, RECORD, RECORD)).toBeNull();
    expect(nextRecordOrigin(REPORT, RECORD, "/dashboard/settings")).toBeNull();
  });

  it("goes back to the page of her record that was open", () => {
    rememberRecordUrl(`${RECORD}?tab=labs`);
    expect(recordUrlFor(RECORD)).toBe(`${RECORD}?tab=labs`);
    expect(recordUrlFor("/dashboard/patients/other")).toBe(
      "/dashboard/patients/other"
    );
  });
});
