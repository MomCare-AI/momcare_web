import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const reset = vi.fn();
vi.mock("@/features/ngo/services/ngoPasswordReset", () => ({
  NgoResetError: class extends Error {},
  verifyNgoResetToken: () => Promise.resolve(),
  resetNgoPassword: (...args: unknown[]) => reset(...args),
}));

import { NgoResetPasswordClient } from "./NgoResetPasswordClient";

describe("NGO password reset", () => {
  // The hospital reset said the rule before sending; this page only after (validation
  // audit, 10 Dec 2026).
  it("says the password rule before sending, as the hospital reset does", async () => {
    render(<NgoResetPasswordClient uid="u" token="t" />);
    const password = await screen.findByLabelText(/^New password/);
    fireEvent.change(password, { target: { value: "alllowercase1" } });
    fireEvent.change(screen.getByLabelText(/Confirm/), {
      target: { value: "alllowercase1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Set password" }));

    expect(
      await screen.findByText("Password needs an uppercase letter.")
    ).toBeTruthy();
    expect(reset).not.toHaveBeenCalled();
  });
});
