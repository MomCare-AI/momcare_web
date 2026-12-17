import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { EnrolledNotice } from "./EnrolledNotice";

describe("EnrolledNotice", () => {
  afterEach(cleanup);

  it("names the MRN when she has one", () => {
    render(<EnrolledNotice fullName="Fatima Noor" mrn="MRN-77" />);
    expect(screen.getByRole("paragraph").textContent).toBe(
      "Fatima Noor enrolled — medical record number MRN-77."
    );
  });

  it("does not promise a number she has not got", () => {
    render(<EnrolledNotice fullName="Fatima Noor" mrn={null} />);
    const text = screen.getByRole("paragraph").textContent;
    expect(text).toBe("Fatima Noor enrolled.");
    expect(text).not.toMatch(/medical record number/);
  });
});
