import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ResetPasswordPageClient } from "./ResetPasswordPageClient";

/**
 * The same page opens a staff invitation (a brand-new account choosing its
 * first password) and a password reset. The token check answers only
 * "valid", so the wording has to be true for both: an invited nurse was told
 * she was doing "Account recovery" and that she was changing her password
 * (local end-to-end run, 17 Dec 2026).
 */
describe("ResetPasswordPageClient wording", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("does not call a first password a recovery or a change", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ valid: true }), { status: 200 })
        )
    );
    render(<ResetPasswordPageClient uid="dWlk" token="tok" />);

    expect(
      await screen.findByRole("heading", { name: "Choose your password" })
    ).toBeTruthy();
    expect(screen.queryByText(/account recovery/i)).toBeNull();
    expect(screen.queryByText(/set a new password/i)).toBeNull();
  });
});
