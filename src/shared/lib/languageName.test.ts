import { describe, expect, it } from "vitest";

import { languageName } from "./languageName";

describe("languageName", () => {
  it("names a language from its code", () => {
    expect(languageName("en")).toBe("English");
    expect(languageName("ur")).toBe("Urdu");
  });

  it("keeps a value that is not a code, and nothing for nothing", () => {
    expect(languageName("Punjabi (Shahmukhi)")).toBe("Punjabi (Shahmukhi)");
    expect(languageName(null)).toBeNull();
    expect(languageName("")).toBeNull();
  });
});
