import { describe, expect, it } from "vitest";

import { ngoApplicationError, submitNgoApplication } from "./registerNgo";

describe("ngoApplicationError", () => {
  it("uses the server's own sentence when it sends one", () => {
    expect(
      ngoApplicationError({ detail: "Registration is closed." }, 400)
    ).toBe("Registration is closed.");
  });

  it("leads with the field the refusal is about, in plain words", () => {
    expect(
      ngoApplicationError(
        { registration_number: ["An application with this number exists."] },
        400
      )
    ).toBe("Registration number: An application with this number exists.");
  });

  it("reads a refusal about one item of a list", () => {
    expect(
      ngoApplicationError(
        { service_areas: [{ admin1: ["Not a province."] }] },
        400
      )
    ).toBe("Areas of operation: Not a province.");
  });

  it("falls back to a safe sentence, and says so when asked to slow down", () => {
    expect(ngoApplicationError(null, 500)).toBe(
      "Registration failed. Please try again."
    );
    expect(ngoApplicationError({}, 429)).toMatch(/too many attempts/i);
  });
});

describe("submitNgoApplication", () => {
  it("refuses to upload before the required documents are chosen", async () => {
    await expect(submitNgoApplication({} as never, [])).rejects.toThrow(
      "Upload every required document before submitting."
    );
  });
});
