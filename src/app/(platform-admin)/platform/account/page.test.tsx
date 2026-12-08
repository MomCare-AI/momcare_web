import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import PlatformAccountPage from "./page";

resetNgoTestState();

describe("platform admin: my security", () => {
  it("shows the two-step sign-in settings for the signed-in account", async () => {
    stubNgoApi({
      "GET /api/auth/mfa/": {
        body: {
          enabled: false,
          pending_setup: false,
          confirmed_at: null,
          recovery_codes_remaining: 0,
          required: false,
          this_session_verified: false,
        },
      },
    });
    renderWithClient(<PlatformAccountPage />);
    expect(screen.getByRole("heading", { name: "My security" })).toBeTruthy();
    expect(await screen.findByText("Two-step sign-in")).toBeTruthy();
    expect(
      await screen.findByRole("button", { name: "Turn on two-step sign-in" })
    ).toBeTruthy();
  });
});
