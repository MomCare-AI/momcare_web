import { describe, expect, it } from "vitest";

import { initialsOf } from "./initials";

describe("initialsOf", () => {
  it("takes the first letters of the first two words, in capitals", () => {
    expect(initialsOf("sam admin")).toBe("SA");
    expect(initialsOf("Ayesha Bibi Khan")).toBe("AB");
  });

  it("works from an email address, ignoring the domain", () => {
    expect(initialsOf("sam.admin@momcare.example")).toBe("SA");
    expect(initialsOf("sam@momcare.example")).toBe("S");
  });

  it("falls back to a question mark when there is nothing to use", () => {
    expect(initialsOf("")).toBe("?");
    expect(initialsOf("  ")).toBe("?");
  });
});
