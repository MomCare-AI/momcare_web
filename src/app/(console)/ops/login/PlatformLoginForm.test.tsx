import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { PlatformLoginForm } from "./PlatformLoginForm";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
}));

resetNgoTestState();
beforeEach(() => push.mockClear());

const LOGIN = "POST /api/auth/login/";
const VERIFY = "POST /api/auth/mfa/verify/";
const LOGOUT = "POST /api/auth/logout/";
const ADMIN = {
  id: "u1",
  email: "sam@momcare.example",
  role_code: "platform_admin",
};
const CHALLENGE = {
  mfa_required: true,
  mfa_token: "signed-token",
  mfa_methods: ["totp", "recovery_code"],
  expires_in: 300,
};

function signIn(email = "sam@momcare.example", password = "pw") {
  fireEvent.change(screen.getByPlaceholderText("Email address"), {
    target: { value: email },
  });
  fireEvent.change(screen.getByPlaceholderText("Password"), {
    target: { value: password },
  });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("platform console sign-in", () => {
  it("goes straight in for an account without two-step sign-in", async () => {
    stubNgoApi({ [LOGIN]: { body: { access: "t", user: ADMIN } } });
    renderWithClient(<PlatformLoginForm />);
    signIn();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/platform"));
  });

  it("asks for the app's code after the password, and keeps no session until it is right", async () => {
    const { calls } = stubNgoApi({
      [LOGIN]: { body: CHALLENGE },
      [VERIFY]: { body: { access: "t", user: ADMIN } },
    });
    renderWithClient(<PlatformLoginForm />);
    signIn();

    expect(await screen.findByText("Two-step sign-in")).toBeTruthy();
    expect(screen.queryByPlaceholderText("Password")).toBeNull();
    expect(push).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Authentication code"), {
      target: { value: "492039" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Verify and sign in" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/platform"));
    expect(
      calls.find((c) => c.pathname === "/api/auth/mfa/verify/")?.body
    ).toEqual({ mfa_token: "signed-token", code: "492039" });
  });

  it("signs in with a recovery code when the phone is lost", async () => {
    const { calls } = stubNgoApi({
      [LOGIN]: { body: CHALLENGE },
      [VERIFY]: { body: { access: "t", user: ADMIN } },
    });
    renderWithClient(<PlatformLoginForm />);
    signIn();
    fireEvent.click(
      await screen.findByRole("button", { name: "Use a recovery code" })
    );
    fireEvent.change(screen.getByLabelText("Recovery code"), {
      target: { value: "3f9a-1c2b-8d4e-7a60" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Verify and sign in" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/platform"));
    expect(
      calls.find((c) => c.pathname === "/api/auth/mfa/verify/")?.body
    ).toEqual({
      mfa_token: "signed-token",
      recovery_code: "3f9a-1c2b-8d4e-7a60",
    });
  });

  it("shows the server's words for a wrong code and lets her try again on the same step", async () => {
    stubNgoApi({
      [LOGIN]: { body: CHALLENGE },
      [VERIFY]: {
        status: 400,
        body: { detail: "That code is not valid.", code: "invalid_code" },
      },
    });
    renderWithClient(<PlatformLoginForm />);
    signIn();
    fireEvent.change(await screen.findByLabelText("Authentication code"), {
      target: { value: "000000" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Verify and sign in" }));

    expect(await screen.findByText("That code is not valid.")).toBeTruthy();
    expect(screen.getByLabelText("Authentication code")).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });

  it("returns to the password step when the sign-in expired", async () => {
    stubNgoApi({
      [LOGIN]: { body: CHALLENGE },
      [VERIFY]: {
        status: 401,
        body: {
          detail:
            "This sign-in has expired or was already used. Enter your password again.",
          code: "mfa_token_invalid",
        },
      },
    });
    renderWithClient(<PlatformLoginForm />);
    signIn();
    fireEvent.change(await screen.findByLabelText("Authentication code"), {
      target: { value: "492039" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Verify and sign in" }));

    expect(await screen.findByPlaceholderText("Password")).toBeTruthy();
    expect(screen.getByText(/Enter your password again/)).toBeTruthy();
  });

  it("goes back to the password step on request", async () => {
    stubNgoApi({ [LOGIN]: { body: CHALLENGE } });
    renderWithClient(<PlatformLoginForm />);
    signIn();
    fireEvent.click(
      await screen.findByRole("button", { name: "Back to sign in" })
    );
    expect(await screen.findByPlaceholderText("Password")).toBeTruthy();
  });

  it("refuses an account that is not a platform admin, even after the code, and signs it out", async () => {
    const { calls } = stubNgoApi({
      [LOGIN]: { body: CHALLENGE },
      [VERIFY]: {
        body: {
          access: "t",
          user: { id: "u2", email: "a@h.org", role_code: "hospital_admin" },
        },
      },
      [LOGOUT]: { body: {} },
    });
    renderWithClient(<PlatformLoginForm />);
    signIn("a@h.org");
    fireEvent.change(await screen.findByLabelText("Authentication code"), {
      target: { value: "492039" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Verify and sign in" }));

    expect(await screen.findByText("Invalid email or password.")).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
    expect(calls.some((c) => c.pathname === "/api/auth/logout/")).toBe(true);
  });

  it("keeps a wrong password as one generic message", async () => {
    stubNgoApi({
      [LOGIN]: { status: 401, body: { detail: "Invalid credentials." } },
    });
    renderWithClient(<PlatformLoginForm />);
    signIn("sam@momcare.example", "bad");
    expect(await screen.findByText("Invalid email or password.")).toBeTruthy();
    expect(screen.queryByText("Two-step sign-in")).toBeNull();
  });
});
