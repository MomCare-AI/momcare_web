import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CaseProgress, stepsDone } from "./caseSteps";

describe("the way of a case", () => {
  it("counts the steps behind it, and all of them once it is closed", () => {
    expect(stepsDone("requested")).toBe(1);
    expect(stepsDone("en_route")).toBe(4);
    expect(stepsDone("closed")).toBe(6);
  });

  it("shows no way for a cancelled case", () => {
    const { container } = render(<CaseProgress status="cancelled" />);
    expect(container.innerHTML).toBe("");
  });
});
