import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import type { MfaSetup, MfaStatus } from "@/features/security/types";

import { MfaSection } from "./MfaSection";

resetNgoTestState();

const STATUS = "GET /api/auth/mfa/";
const SETUP = "POST /api/auth/mfa/setup/";
const CONFIRM = "POST /api/auth/mfa/confirm/";
const CODES = "POST /api/auth/mfa/recovery-codes/";
const DISABLE = "POST /api/auth/mfa/disable/";

const OFF: MfaStatus = {
  enabled: false,
  pending_setup: false,
  confirmed_at: null,
  recovery_codes_remaining: 0,
  required: false,
  this_session_verified: false,
};
const ON: MfaStatus = {
  ...OFF,
  enabled: true,
  confirmed_at: "2026-12-01T09:00:00Z",
  recovery_codes_remaining: 10,
  this_session_verified: true,
};
const SETUP_BODY: MfaSetup = {
  secret: "JBSWY3DPEHPK3PXP",
  provisioning_uri:
    "otpauth://totp/MomCare:sam%40momcare.example?secret=JBSWY3DPEHPK3PXP",
  issuer: "MomCare",
  account_name: "sam@momcare.example",
  digits: 6,
  period: 30,
  algorithm: "SHA1",
};
const RECOVERY = Array.from({ length: 10 }, (_, i) => `aaaa-bbbb-cccc-000${i}`);

const type = (label: RegExp | string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("the NGO administrator's two-step sign-in", () => {
  it("says it is off, and offers to turn it on", async () => {
    stubNgoApi({ [STATUS]: { body: OFF } });
    renderWithClient(<MfaSection />);
    expect(await screen.findByText("Off")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Turn on two-step sign-in" })
    ).toBeTruthy();
  });

  it("says it is required when the platform insists", async () => {
    stubNgoApi({ [STATUS]: { body: { ...OFF, required: true } } });
    renderWithClient(<MfaSection />);
    expect(
      await screen.findByText(/is required for your account/)
    ).toBeTruthy();
  });

  it("walks through setup: key, code, then the recovery codes once", async () => {
    let enabled = false;
    const { calls } = stubNgoApi({
      [STATUS]: () => ({ body: enabled ? ON : OFF }),
      [SETUP]: { status: 201, body: SETUP_BODY },
      [CONFIRM]: () => {
        enabled = true;
        return { body: { enabled: true, recovery_codes: RECOVERY } };
      },
    });
    renderWithClient(<MfaSection />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Turn on two-step sign-in" })
    );

    // The key is shown in groups, with a link a phone can open directly.
    expect((await screen.findByLabelText("Setup key")).textContent).toBe(
      "JBSW Y3DP EHPK 3PXP"
    );
    expect(
      screen
        .getByRole("link", { name: "Open in authenticator app" })
        .getAttribute("href")
    ).toBe(SETUP_BODY.provisioning_uri);

    type("Code from your authenticator app", "492 039");
    type("Your password", "Correct-Horse-9");
    fireEvent.click(screen.getByRole("button", { name: "Turn on" }));

    const list = await screen.findByRole("list", { name: "Recovery codes" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(10);
    expect(screen.getByText(/shown only once/)).toBeTruthy();
    expect(
      calls.find((c) => c.method === "POST" && c.pathname.endsWith("/confirm/"))
        ?.body
    ).toEqual({
      code: "492039",
      password: "Correct-Horse-9",
    });

    // Once she has saved them they are gone from the screen, and it reads On.
    fireEvent.click(screen.getByRole("button", { name: "I have saved them" }));
    await waitFor(() =>
      expect(screen.queryByRole("list", { name: "Recovery codes" })).toBeNull()
    );
    expect(await screen.findByText("On")).toBeTruthy();
    expect(screen.getByText("10")).toBeTruthy();
  });

  it("will not send a code that is not 6 digits", async () => {
    const { calls } = stubNgoApi({
      [STATUS]: { body: OFF },
      [SETUP]: { status: 201, body: SETUP_BODY },
    });
    renderWithClient(<MfaSection />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Turn on two-step sign-in" })
    );
    await screen.findByLabelText("Setup key");
    type("Code from your authenticator app", "12345");
    fireEvent.click(screen.getByRole("button", { name: "Turn on" }));
    expect(
      await screen.findByText(
        "Enter the 6-digit code from your authenticator app."
      )
    ).toBeTruthy();
    expect(calls.some((c) => c.pathname.endsWith("/confirm/"))).toBe(false);
  });

  it("will not turn it on without the password (review batch 49)", async () => {
    const { calls } = stubNgoApi({
      [STATUS]: { body: OFF },
      [SETUP]: { status: 201, body: SETUP_BODY },
    });
    renderWithClient(<MfaSection />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Turn on two-step sign-in" })
    );
    await screen.findByLabelText("Setup key");
    type("Code from your authenticator app", "492039");
    fireEvent.click(screen.getByRole("button", { name: "Turn on" }));
    expect(await screen.findByText("Enter your password.")).toBeTruthy();
    expect(calls.some((c) => c.pathname.endsWith("/confirm/"))).toBe(false);
  });

  it("shows the server's words for a wrong code and stays on the step", async () => {
    stubNgoApi({
      [STATUS]: { body: OFF },
      [SETUP]: { status: 201, body: SETUP_BODY },
      [CONFIRM]: {
        status: 400,
        body: { detail: "That code is not valid.", code: "invalid_code" },
      },
    });
    renderWithClient(<MfaSection />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Turn on two-step sign-in" })
    );
    await screen.findByLabelText("Setup key");
    type("Code from your authenticator app", "000000");
    type("Your password", "Correct-Horse-9");
    fireEvent.click(screen.getByRole("button", { name: "Turn on" }));
    expect(await screen.findByText("That code is not valid.")).toBeTruthy();
    expect(screen.getByLabelText("Setup key")).toBeTruthy();
  });

  it("shows when an account cannot start (the server says why)", async () => {
    stubNgoApi({
      [STATUS]: { body: OFF },
      [SETUP]: {
        status: 409,
        body: {
          detail: "Two-step sign-in is already on.",
          code: "mfa_already_enabled",
        },
      },
    });
    renderWithClient(<MfaSection />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Turn on two-step sign-in" })
    );
    expect(
      await screen.findByText("Two-step sign-in is already on.")
    ).toBeTruthy();
  });

  it("shows how many recovery codes are left and warns when few remain", async () => {
    stubNgoApi({
      [STATUS]: { body: { ...ON, recovery_codes_remaining: 1 } },
    });
    renderWithClient(<MfaSection />);
    expect(
      await screen.findByText(/get new ones before you run out/)
    ).toBeTruthy();
  });

  it("gets new recovery codes with a current code, and shows them once", async () => {
    const { calls } = stubNgoApi({
      [STATUS]: { body: ON },
      [CODES]: { body: { recovery_codes: RECOVERY } },
    });
    renderWithClient(<MfaSection />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Get new recovery codes" })
    );
    type("Code from your authenticator app", "492039");
    fireEvent.click(screen.getByRole("button", { name: "Get new codes" }));
    expect(
      await screen.findByRole("list", { name: "Recovery codes" })
    ).toBeTruthy();
    expect(
      calls.find((c) => c.pathname.endsWith("/recovery-codes/"))?.body
    ).toEqual({
      code: "492039",
    });
  });

  it("turns off only with the password and a code, and sends both", async () => {
    const { calls } = stubNgoApi({
      [STATUS]: { body: ON },
      [DISABLE]: { body: { enabled: false } },
    });
    renderWithClient(<MfaSection />);
    fireEvent.click(await screen.findByRole("button", { name: "Turn off" }));

    fireEvent.click(
      screen.getByRole("button", { name: "Turn off", hidden: false })
    );
    // Nothing is sent without the password.
    expect(await screen.findByText("Enter your password.")).toBeTruthy();
    expect(calls.some((c) => c.pathname.endsWith("/disable/"))).toBe(false);

    type("Password", "correct-horse");
    type("Code from your authenticator app", "492039");
    fireEvent.click(
      screen.getAllByRole("button", { name: "Turn off" }).at(-1)!
    );
    await waitFor(() =>
      expect(calls.find((c) => c.pathname.endsWith("/disable/"))?.body).toEqual(
        {
          password: "correct-horse",
          code: "492039",
        }
      )
    );
  });

  it("can turn off with a recovery code instead of the app", async () => {
    const { calls } = stubNgoApi({
      [STATUS]: { body: ON },
      [DISABLE]: { body: { enabled: false } },
    });
    renderWithClient(<MfaSection />);
    fireEvent.click(await screen.findByRole("button", { name: "Turn off" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Use a recovery code" })
    );
    type("Password", "pw");
    type("Recovery code", "3f9a-1c2b-8d4e-7a60");
    fireEvent.click(
      screen.getAllByRole("button", { name: "Turn off" }).at(-1)!
    );
    await waitFor(() =>
      expect(calls.find((c) => c.pathname.endsWith("/disable/"))?.body).toEqual(
        {
          password: "pw",
          recovery_code: "3f9a-1c2b-8d4e-7a60",
        }
      )
    );
  });

  it("offers no way to turn it off when the platform requires it", async () => {
    stubNgoApi({ [STATUS]: { body: { ...ON, required: true } } });
    renderWithClient(<MfaSection />);
    expect(await screen.findByText(/cannot be turned off/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Turn off" })).toBeNull();
  });

  it("says why when the status cannot be read", async () => {
    stubNgoApi({
      [STATUS]: {
        status: 403,
        body: { detail: "You do not have permission to do that." },
      },
    });
    renderWithClient(<MfaSection />);
    expect(
      await screen.findByText("You do not have permission to do that.")
    ).toBeTruthy();
  });
});

describe("the NGO administrator's two-step sign-in: checks before anything is sent", () => {
  it("asks for the recovery code, not the app's, once that way is chosen, and sends nothing without it", async () => {
    const { calls } = stubNgoApi({
      [STATUS]: { body: ON },
      [DISABLE]: { body: { enabled: false } },
    });
    renderWithClient(<MfaSection />);
    fireEvent.click(await screen.findByRole("button", { name: "Turn off" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Use a recovery code" })
    );
    type("Password", "pw");
    fireEvent.click(
      screen.getAllByRole("button", { name: "Turn off" }).at(-1)!
    );
    expect(
      await screen.findByText("Enter one of your recovery codes.")
    ).toBeTruthy();
    expect(calls.some((c) => c.pathname.endsWith("/disable/"))).toBe(false);
  });

  it("asks for the app's six digits, and sends nothing without them", async () => {
    const { calls } = stubNgoApi({
      [STATUS]: { body: ON },
      [DISABLE]: { body: { enabled: false } },
    });
    renderWithClient(<MfaSection />);
    fireEvent.click(await screen.findByRole("button", { name: "Turn off" }));
    type("Password", "pw");
    type("Code from your authenticator app", "123");
    fireEvent.click(
      screen.getAllByRole("button", { name: "Turn off" }).at(-1)!
    );
    expect(
      await screen.findByText(
        "Enter the 6-digit code from your authenticator app."
      )
    ).toBeTruthy();
    expect(calls.some((c) => c.pathname.endsWith("/disable/"))).toBe(false);
  });

  it("does not carry a typed code over to the other way of proving", async () => {
    stubNgoApi({ [STATUS]: { body: ON } });
    renderWithClient(<MfaSection />);
    fireEvent.click(await screen.findByRole("button", { name: "Turn off" }));
    type("Code from your authenticator app", "492039");
    fireEvent.click(
      screen.getByRole("button", { name: "Use a recovery code" })
    );
    expect(
      (screen.getByLabelText("Recovery code") as HTMLInputElement).value
    ).toBe("");
  });

  it("goes back to the summary on Cancel and forgets what was typed", async () => {
    stubNgoApi({ [STATUS]: { body: ON } });
    renderWithClient(<MfaSection />);
    fireEvent.click(await screen.findByRole("button", { name: "Turn off" }));
    type("Password", "secret");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(
      await screen.findByRole("button", { name: "Get new recovery codes" })
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Turn off" }));
    expect((screen.getByLabelText("Password") as HTMLInputElement).value).toBe(
      ""
    );
  });

  it("turning it on again after cancelling starts from a clean field", async () => {
    stubNgoApi({
      [STATUS]: { body: OFF },
      [SETUP]: { status: 201, body: SETUP_BODY },
    });
    renderWithClient(<MfaSection />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Turn on two-step sign-in" })
    );
    await screen.findByLabelText("Setup key");
    type("Code from your authenticator app", "12");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Turn on two-step sign-in" })
    );
    await screen.findByLabelText("Setup key");
    expect(
      (
        screen.getByLabelText(
          "Code from your authenticator app"
        ) as HTMLInputElement
      ).value
    ).toBe("");
  });

  it("copies the recovery codes when asked, and says so", async () => {
    const written: string[] = [];
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (t: string) => void written.push(t) },
      configurable: true,
    });
    stubNgoApi({
      [STATUS]: { body: ON },
      [CODES]: { body: { recovery_codes: RECOVERY } },
    });
    renderWithClient(<MfaSection />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Get new recovery codes" })
    );
    type("Code from your authenticator app", "492039");
    fireEvent.click(screen.getByRole("button", { name: "Get new codes" }));
    fireEvent.click(await screen.findByRole("button", { name: "Copy codes" }));
    expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
    expect(written).toEqual([RECOVERY.join("\n")]);
  });
});
