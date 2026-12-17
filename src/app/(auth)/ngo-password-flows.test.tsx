/**
 * The NGO account-recovery screens and NGO sign-in, against the platform's
 * shared auth endpoints (fetch is stubbed; nothing here proves the live API).
 * Same wording and behaviour as the hospital screens in password-flows.test.tsx:
 * a dead link is caught before the form, a weak password shows the server's
 * words, and nothing reveals whether an address has an account.
 */

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { completeNgoMfa, signInNgo } from "@/features/ngo/services/ngoAuth";
import { NgoForgotPasswordClient } from "./forgot-password/ngo/components/NgoForgotPasswordClient";
import { NgoResetPasswordClient } from "./reset-password/ngo/[uid]/[token]/components/NgoResetPasswordClient";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

type Reply = { status?: number; body?: unknown };
let replies: Record<string, Reply>;
let calls: { path: string; body: unknown }[];

beforeEach(() => {
  replies = {};
  calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const path = new URL(url, "http://x").pathname;
      calls.push({
        path,
        body: init?.body ? JSON.parse(String(init.body)) : null,
      });
      const reply = replies[path] ?? { status: 200, body: {} };
      return new Response(JSON.stringify(reply.body ?? {}), {
        status: reply.status ?? 200,
      });
    })
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

const type = (field: HTMLElement, value: string) =>
  fireEvent.change(field, { target: { value } });

const SLOW = { timeout: 3000 };

async function requestLink(email: string) {
  render(<NgoForgotPasswordClient />);
  type(screen.getByLabelText(/business email/i), email);
  fireEvent.click(screen.getByRole("button", { name: /send reset link/i }));
  return screen.findByText("Link sent", {}, SLOW);
}

describe("NGO forgot password", () => {
  it("asks the server for a link and confirms without revealing the account", async () => {
    await requestLink("someone@ngo.org");
    expect(calls[0]).toEqual({
      path: "/api/auth/forgot-password/",
      body: { email: "someone@ngo.org" },
    });
    expect(screen.getByText(/belongs to a MomCare NGO account/i)).toBeTruthy();
    // No demo link, no "preview" notice: the email is the only way in.
    expect(screen.queryByText(/preview/i)).toBeNull();
    expect(screen.queryByRole("link", { name: /demo reset link/i })).toBeNull();
  });

  it("asks for an email instead of sending nothing", async () => {
    render(<NgoForgotPasswordClient />);
    fireEvent.click(screen.getByRole("button", { name: /send reset link/i }));
    expect(
      await screen.findByText("Enter the business email you sign in with.")
    ).toBeTruthy();
    expect(calls).toHaveLength(0);
  });

  it("names the rate limit when the server answers 429", async () => {
    replies["/api/auth/forgot-password/"] = { status: 429, body: {} };
    render(<NgoForgotPasswordClient />);
    type(screen.getByLabelText(/business email/i), "a@b.org");
    fireEvent.click(screen.getByRole("button", { name: /send reset link/i }));
    expect(
      await screen.findByText(/too many attempts/i, {}, SLOW)
    ).toBeTruthy();
  });

  it("sends the person back to the NGO side of sign-in", async () => {
    await requestLink("x@y.org");
    expect(
      screen
        .getByRole("link", { name: /back to sign in/i })
        .getAttribute("href")
    ).toBe("/login?portal=ngo");
  });
});

describe("NGO reset password", () => {
  const fill = (password: string, confirm = password) => {
    type(screen.getByLabelText(/^new password$/i), password);
    type(screen.getByLabelText(/confirm password/i), confirm);
    fireEvent.click(screen.getByRole("button", { name: /set password/i }));
  };

  it("shows the dead-link state at once, without ever showing the form", async () => {
    replies["/api/auth/verify-reset-token/"] = {
      status: 400,
      body: { detail: "This reset link is not valid." },
    };
    render(<NgoResetPasswordClient uid="nope" token="nope" />);
    expect(
      await screen.findByText("This reset link is not valid.", {}, SLOW)
    ).toBeTruthy();
    expect(screen.queryByLabelText(/^new password$/i)).toBeNull();
    expect(
      screen
        .getByRole("link", { name: /request a new link/i })
        .getAttribute("href")
    ).toBe("/forgot-password/ngo");
  });

  it("reads right for an invitation as well as a reset (local e2e, 17 Dec)", async () => {
    render(<NgoResetPasswordClient uid="u" token="t" />);
    expect(
      await screen.findByRole("heading", { name: "Choose your password" }, SLOW)
    ).toBeTruthy();
    expect(screen.queryByText(/account recovery/i)).toBeNull();
    expect(screen.queryByText(/set a new password/i)).toBeNull();
  });

  it("never promises a one-hour link: an invitation lasts 72 hours", async () => {
    replies["/api/auth/verify-reset-token/"] = {
      status: 400,
      body: { detail: "This reset link is not valid." },
    };
    render(<NgoResetPasswordClient uid="nope" token="nope" />);
    await screen.findByText("This reset link is not valid.", {}, SLOW);
    expect(screen.queryByText(/one hour/i)).toBeNull();
  });

  it("catches a mismatch without calling the server", async () => {
    render(<NgoResetPasswordClient uid="u" token="t" />);
    await screen.findByLabelText(/^new password$/i, {}, SLOW);
    fill("Longenough1", "Different1");
    expect(await screen.findByText(/passwords don't match/i)).toBeTruthy();
    expect(calls.some((c) => c.path === "/api/auth/reset-password/")).toBe(
      false
    );
  });

  it("shows the server's wording for a weak password and keeps the form", async () => {
    replies["/api/auth/reset-password/"] = {
      status: 400,
      body: {
        new_password: ["This password is too common."],
      },
    };
    render(<NgoResetPasswordClient uid="u" token="t" />);
    await screen.findByLabelText(/^new password$/i, {}, SLOW);
    // Passes the page's own rule (checked before sending), refused by the server.
    fill("Password123");
    expect(await screen.findByText(/too common/i, {}, SLOW)).toBeTruthy();
    expect(screen.getByLabelText(/^new password$/i)).toBeTruthy();
  });

  it("sends the uid, token and new password, then points to NGO sign-in", async () => {
    const view = render(<NgoResetPasswordClient uid="u1" token="t1" />);
    await screen.findByLabelText(/^new password$/i, {}, SLOW);
    fill("BrandNewPass9");
    expect(await screen.findByText("Password set", {}, SLOW)).toBeTruthy();
    expect(calls.at(-1)).toEqual({
      path: "/api/auth/reset-password/",
      body: { uid: "u1", token: "t1", new_password: "BrandNewPass9" },
    });
    expect(
      within(view.container)
        .getByRole("link", { name: /go to sign in/i })
        .getAttribute("href")
    ).toBe("/login?portal=ngo");
  });
});

describe("NGO sign-in", () => {
  const ngoUser = {
    id: "u-1",
    email: "admin@ngo.org",
    first_name: "Nadia",
    last_name: "Rauf",
    role_code: "ngo_admin",
    portal: "ngo",
    ngo_id: "n1",
    ngo_name: "Sehat Trust",
    ngo_badge: "Verified by MomCare",
  };

  it("opens a session for an NGO account", async () => {
    replies["/api/auth/login/"] = {
      body: { access: "token", user: ngoUser },
    };
    const out = await signInNgo("admin@ngo.org", "pw");
    expect(out.status).toBe("signed_in");
    expect(out).toMatchObject({
      session: {
        userId: "u-1",
        organizationName: "Sehat Trust",
        displayName: "Nadia Rauf",
        roleCode: "ngo_admin",
        badge: "Verified by MomCare",
      },
    });
  });

  it("asks for a code, and opens no session, when two-step sign-in is on", async () => {
    replies["/api/auth/login/"] = {
      body: {
        mfa_required: true,
        mfa_token: "signed-token",
        mfa_methods: ["totp", "recovery_code"],
        expires_in: 300,
      },
    };
    const out = await signInNgo("admin@ngo.org", "pw");
    expect(out).toEqual({
      status: "mfa_required",
      challenge: { token: "signed-token", expiresIn: 300 },
    });
    expect(calls.some((c) => c.path === "/api/auth/logout/")).toBe(false);
  });

  it("finishes with the app's code, sending the token and the code only", async () => {
    replies["/api/auth/mfa/verify/"] = {
      body: { access: "token", user: ngoUser },
    };
    const session = await completeNgoMfa(
      { token: "signed-token", expiresIn: 300 },
      { code: "492039" }
    );
    expect(session.organizationName).toBe("Sehat Trust");
    expect(calls.at(-1)).toEqual({
      path: "/api/auth/mfa/verify/",
      body: { mfa_token: "signed-token", code: "492039" },
    });
  });

  it("sends a recovery code under its own name", async () => {
    replies["/api/auth/mfa/verify/"] = {
      body: { access: "token", user: ngoUser },
    };
    await completeNgoMfa(
      { token: "signed-token", expiresIn: 300 },
      { recoveryCode: "3f9a-1c2b-8d4e-7a60" }
    );
    expect(calls.at(-1)?.body).toEqual({
      mfa_token: "signed-token",
      recovery_code: "3f9a-1c2b-8d4e-7a60",
    });
  });

  it("refuses a hospital account that passes the code step, and closes its session", async () => {
    replies["/api/auth/mfa/verify/"] = {
      body: { access: "token", user: { ...ngoUser, portal: "hospital" } },
    };
    await expect(
      completeNgoMfa({ token: "t", expiresIn: 300 }, { code: "492039" })
    ).rejects.toThrow("Invalid business email or password.");
    expect(calls.some((c) => c.path === "/api/auth/logout/")).toBe(true);
  });

  it("shows the server's words for a wrong code", async () => {
    replies["/api/auth/mfa/verify/"] = {
      status: 400,
      body: { detail: "That code is not valid.", code: "invalid_code" },
    };
    await expect(
      completeNgoMfa({ token: "t", expiresIn: 300 }, { code: "000000" })
    ).rejects.toThrow("That code is not valid.");
  });

  it("refuses a hospital account with the same words as a wrong password, and closes its session", async () => {
    replies["/api/auth/login/"] = {
      body: { access: "token", user: { ...ngoUser, portal: "hospital" } },
    };
    await expect(signInNgo("nurse@h.org", "pw")).rejects.toThrow(
      "Invalid business email or password."
    );
    expect(calls.some((c) => c.path === "/api/auth/logout/")).toBe(true);
  });

  it("shows a suspended organisation's reason and keeps a wrong password generic", async () => {
    replies["/api/auth/login/"] = {
      status: 403,
      body: { detail: "This organisation is suspended." },
    };
    await expect(signInNgo("a@b.org", "pw")).rejects.toThrow(/suspended/);
    replies["/api/auth/login/"] = { status: 401, body: { detail: "nope" } };
    await expect(signInNgo("a@b.org", "bad")).rejects.toThrow(
      "Invalid business email or password."
    );
  });
});
