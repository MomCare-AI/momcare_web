import { describe, expect, it } from "vitest";

import { APPROVED, DISMISSED, PENDING } from "./testing/hospitalAccount";
import {
  LICENCE_MAX_BYTES,
  REASON_MAX,
  canAsk,
  closureSummary,
  licenceProblem,
  linkMinutes,
  reasonProblem,
  uploadedText,
} from "./words";

const file = (type: string, size = 1000) => {
  const f = new File(["x"], "scan", { type });
  Object.defineProperty(f, "size", { value: size });
  return f;
};

describe("licenceProblem", () => {
  it("asks for a file first", () => {
    expect(licenceProblem(null)).toBe("Choose the scan of your licence first.");
  });

  it("accepts the four kinds the server accepts", () => {
    for (const type of [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
    ])
      expect(licenceProblem(file(type))).toBeNull();
  });

  it("refuses anything else", () => {
    expect(licenceProblem(file("image/gif"))).toBe(
      "Use a JPEG, PNG, WebP or PDF file."
    );
    expect(licenceProblem(file("text/csv"))).toBe(
      "Use a JPEG, PNG, WebP or PDF file."
    );
    expect(licenceProblem(file(""))).toBe("Use a JPEG, PNG, WebP or PDF file.");
  });

  it("refuses an empty file, and says so before the type", () => {
    expect(licenceProblem(file("image/gif", 0))).toBe("That file is empty.");
    expect(licenceProblem(file("application/pdf", 0))).toBe(
      "That file is empty."
    );
  });

  it("accepts a file of exactly 10 MB and refuses one byte more", () => {
    expect(
      licenceProblem(file("application/pdf", LICENCE_MAX_BYTES))
    ).toBeNull();
    expect(licenceProblem(file("application/pdf", LICENCE_MAX_BYTES + 1))).toBe(
      "That file is larger than 10 MB."
    );
  });
});

describe("the 10 MB limit, written out", () => {
  // The constant above is the thing under test, so the figure is also written out in bytes.
  it("is 10 MiB: the file of that size goes, one byte more does not", () => {
    expect(licenceProblem(file("image/png", 10_485_760))).toBeNull();
    expect(licenceProblem(file("image/png", 10_485_761))).toBe(
      "That file is larger than 10 MB."
    );
    expect(LICENCE_MAX_BYTES).toBe(10_485_760);
  });
});

describe("reasonProblem", () => {
  it("is optional", () => {
    expect(reasonProblem("")).toBeNull();
    expect(reasonProblem("   ")).toBeNull();
  });

  it("allows up to the limit and refuses more", () => {
    expect(reasonProblem("a".repeat(REASON_MAX))).toBeNull();
    expect(reasonProblem("a".repeat(REASON_MAX + 1))).toBe(
      "The reason must be 1000 characters or fewer."
    );
  });

  it("does not count the spaces round it", () => {
    expect(reasonProblem(`  ${"a".repeat(REASON_MAX)}  `)).toBeNull();
  });
});

describe("closure wording", () => {
  it("says a waiting request has not been decided", () => {
    expect(closureSummary(PENDING, "Asia/Karachi")).toBe(
      "Asked by Sana Malik on Tue 1 Dec, 13:00. A MomCare administrator has not decided yet."
    );
  });

  it("says who approved it and when", () => {
    expect(closureSummary(APPROVED, "Asia/Karachi")).toBe(
      "Asked by Sana Malik on Tue 1 Dec, 13:00. Approved by Omar Raza on Wed 2 Dec, 15:00."
    );
  });

  it("says a declined request left the hospital as it was", () => {
    expect(closureSummary(DISMISSED, "Asia/Karachi")).toBe(
      "Asked by Sana Malik on Tue 1 Dec, 13:00. Not approved by Omar Raza on Wed 2 Dec, 15:00. Your hospital stays as it was."
    );
  });

  it("copes with nobody named", () => {
    const r = {
      ...DISMISSED,
      requested_by_name: "",
      reviewed_by_name: "",
      reviewed_at: null,
    };
    expect(closureSummary(r, "Asia/Karachi")).toContain(
      "Asked by a hospital administrator"
    );
    expect(closureSummary(r, "Asia/Karachi")).toContain(
      "Not approved by a MomCare administrator."
    );
  });

  it("lets a new request be made unless one is waiting", () => {
    expect(canAsk(null)).toBe(true);
    expect(canAsk(undefined)).toBe(true);
    expect(canAsk(DISMISSED)).toBe(true);
    expect(canAsk(APPROVED)).toBe(true);
    expect(canAsk(PENDING)).toBe(false);
  });
});

describe("licence wording", () => {
  it("says when the scan came, or that none is on file", () => {
    expect(uploadedText("2026-11-02T09:30:00Z", "Asia/Karachi")).toBe(
      "On file since Mon 2 Nov, 14:30."
    );
    expect(uploadedText(null, "Asia/Karachi")).toBe("No scan is on file.");
  });

  it("rounds the link's life to minutes, never below one", () => {
    expect(linkMinutes(300)).toBe(5);
    expect(linkMinutes(90)).toBe(2);
    expect(linkMinutes(10)).toBe(1);
    expect(linkMinutes(0)).toBe(1);
  });
});
