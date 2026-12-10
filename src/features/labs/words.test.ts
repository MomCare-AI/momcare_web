import { describe, expect, it } from "vitest";

import { labNumber } from "./words";

describe("labNumber", () => {
  it("drops the stored zeros the report never printed", () => {
    expect(labNumber("245.00")).toBe("245");
    expect(labNumber("10.60")).toBe("10.6");
    expect(labNumber("0.50")).toBe("0.5");
    expect(labNumber("-1.20")).toBe("-1.2");
  });

  it("keeps every digit that carries a value", () => {
    expect(labNumber("10.65")).toBe("10.65");
    expect(labNumber("100")).toBe("100");
    expect(labNumber("1000.00")).toBe("1000");
  });

  it("shows anything that is not a plain decimal as it came", () => {
    expect(labNumber("<5")).toBe("<5");
    expect(labNumber("")).toBe("");
    expect(labNumber(null)).toBe("");
  });
});
