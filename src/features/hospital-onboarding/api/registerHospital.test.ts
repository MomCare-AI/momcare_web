import { describe, expect, it } from "vitest";

import { registrationError } from "./registerHospital";

describe("registrationError (review batch 41)", () => {
  it("names the field the server refused, not just 'Registration failed'", () => {
    expect(
      registrationError({ password: ["This password is too common."] }, 400)
    ).toBe("Password: This password is too common.");
    expect(
      registrationError({ license_number: ["Already registered."] }, 400)
    ).toBe("Licence number: Already registered.");
  });

  it("prefers detail and non-field errors", () => {
    expect(registrationError({ detail: "Slow down." }, 429)).toBe("Slow down.");
    expect(registrationError({ non_field_errors: ["Email taken."] }, 400)).toBe(
      "Email taken."
    );
  });

  it("falls back when the body says nothing", () => {
    expect(registrationError({}, 500)).toBe(
      "Registration failed. Please try again."
    );
    expect(registrationError(null, 429)).toMatch(/Too many attempts/);
  });
});
