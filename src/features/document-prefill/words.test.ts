import { describe, expect, it } from "vitest";

import { LIMIT_BYTES, appliedText, confidenceText, fileProblem } from "./words";

const file = (type: string, size: number) => {
  const f = new File(["x"], "doc", { type });
  Object.defineProperty(f, "size", { value: size });
  return f;
};

describe("fileProblem", () => {
  it("asks for a file first", () => {
    expect(fileProblem(null)).toBe("Choose the document first.");
  });

  it("refuses an empty file", () => {
    expect(fileProblem(file("image/png", 0))).toBe("That file is empty.");
  });

  it("takes a JPEG, PNG, WebP or PDF and nothing else", () => {
    for (const type of [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
    ]) {
      expect(fileProblem(file(type, 1000))).toBeNull();
    }
    for (const type of ["image/gif", "text/plain", "application/zip", ""]) {
      expect(fileProblem(file(type, 1000))).toBe(
        "Use a JPEG, PNG, WebP or PDF file."
      );
    }
  });

  it("allows exactly 10 MB and refuses a byte more", () => {
    expect(LIMIT_BYTES).toBe(10 * 1024 * 1024);
    expect(fileProblem(file("application/pdf", LIMIT_BYTES))).toBeNull();
    expect(fileProblem(file("application/pdf", LIMIT_BYTES + 1))).toBe(
      "That file is larger than 10 MB."
    );
  });

  it("names the wrong kind before the wrong size", () => {
    expect(fileProblem(file("image/gif", LIMIT_BYTES + 1))).toBe(
      "Use a JPEG, PNG, WebP or PDF file."
    );
  });
});

describe("confidenceText", () => {
  it("tells a person how sure the reader was, in words", () => {
    expect(confidenceText(0.95, false)).toBe("Clear");
    expect(confidenceText(0.9, false)).toBe("Clear");
    expect(confidenceText(0.89, false)).toBe("Fairly clear");
    expect(confidenceText(0.1, false)).toBe("Fairly clear");
  });

  it("always says to check a value the server flagged, however sure the reader was", () => {
    expect(confidenceText(0.99, true)).toBe("Check carefully");
    expect(confidenceText(0.2, true)).toBe("Check carefully");
  });
});

describe("appliedText", () => {
  it("says how many values were filled in, and to check them", () => {
    expect(appliedText(0)).toBe("Nothing was filled in.");
    expect(appliedText(1)).toBe(
      "1 value was filled in. Check each against the document."
    );
    expect(appliedText(2)).toBe(
      "2 values were filled in. Check each against the document."
    );
    expect(appliedText(11)).toBe(
      "11 values were filled in. Check each against the document."
    );
  });
});
