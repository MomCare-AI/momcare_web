import { describe, expect, it } from "vitest";

import { makeCode, splitList } from "./codes";

describe("makeCode", () => {
  it("makes a lower-case code the server accepts", () => {
    expect(makeCode("Is she taking iron tablets?", new Set())).toBe(
      "is_she_taking_iron_tablets"
    );
  });

  it("keeps codes unique, and never empty", () => {
    const taken = new Set<string>();
    expect(makeCode("Bleeding", taken)).toBe("bleeding");
    expect(makeCode("Bleeding", taken)).toBe("bleeding_2");
    expect(makeCode("???", taken)).toBe("item");
  });

  it("keeps a long label within the 40-character limit", () => {
    expect(makeCode("x".repeat(100), new Set()).length).toBeLessThanOrEqual(40);
  });
});

describe("splitList", () => {
  it("drops blanks and trims", () => {
    expect(splitList(" yes, ,no ,maybe,")).toEqual(["yes", "no", "maybe"]);
  });
});
