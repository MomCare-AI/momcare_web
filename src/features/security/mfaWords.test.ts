import { describe, expect, it } from "vitest";

import {
  appCode,
  confirmedOn,
  groupedSecret,
  messageOf,
  proofFrom,
  runningLow,
} from "./mfaWords";

describe("groupedSecret", () => {
  it("shows the key in groups of four, as an authenticator app does", () => {
    expect(groupedSecret("JBSWY3DPEHPK3PXP")).toBe("JBSW Y3DP EHPK 3PXP");
    expect(groupedSecret("ABCDEF")).toBe("ABCD EF");
    expect(groupedSecret("")).toBe("");
  });
});

describe("appCode", () => {
  it("takes six digits, with or without spaces", () => {
    expect(appCode("492039")).toBe("492039");
    expect(appCode(" 492 039 ")).toBe("492039");
  });

  it("refuses anything that is not exactly six digits", () => {
    for (const bad of ["", "12345", "1234567", "12345a", "abcdef", "12-345"]) {
      expect(appCode(bad)).toBeNull();
    }
  });
});

describe("proofFrom", () => {
  it("sends the app's code when that is what was asked for", () => {
    expect(proofFrom("492 039", false)).toEqual({ code: "492039" });
    expect(proofFrom("12345", false)).toBeNull();
    // A recovery code is not an app code.
    expect(proofFrom("3f9a-1c2b-8d4e-7a60", false)).toBeNull();
  });

  it("sends a recovery code as typed, trimmed, and not as digits", () => {
    expect(proofFrom("  3f9a-1c2b-8d4e-7a60 ", true)).toEqual({
      recoveryCode: "3f9a-1c2b-8d4e-7a60",
    });
    expect(proofFrom("492039", true)).toEqual({ recoveryCode: "492039" });
    expect(proofFrom("   ", true)).toBeNull();
    expect(proofFrom("", true)).toBeNull();
  });
});

describe("runningLow", () => {
  it("warns at two codes or fewer", () => {
    expect(runningLow(0)).toBe(true);
    expect(runningLow(2)).toBe(true);
    expect(runningLow(3)).toBe(false);
    expect(runningLow(10)).toBe(false);
  });
});

describe("confirmedOn", () => {
  it("gives a date, or nothing", () => {
    expect(confirmedOn(null)).toBe("");
    expect(confirmedOn("2026-12-01T09:00:00Z")).toMatch(/2026/);
    expect(confirmedOn("2026-12-01T09:00:00Z")).toMatch(/Dec/);
  });
});

describe("messageOf", () => {
  it("uses an error's own words, and a plain sentence otherwise", () => {
    expect(messageOf(new Error("That code is not valid."))).toBe(
      "That code is not valid."
    );
    expect(messageOf("boom")).toBe("Something went wrong.");
    expect(messageOf(null)).toBe("Something went wrong.");
  });
});
