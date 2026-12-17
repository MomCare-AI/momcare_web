/**
 * The autofill desync.
 *
 * A password manager fills a form by writing straight to the DOM. React does
 * not see that, so a controlled input's state stays empty while the box on
 * screen plainly shows an email and a password. Submitting sent two empty
 * strings, and the server answered "Invalid credentials." — telling someone
 * their own saved password is wrong.
 *
 * These tests simulate it the way it actually happens: set the DOM value
 * without dispatching the events React listens for.
 */

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import LoginPage from "./page";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/core/api/authFetch", () => ({
  setAccessToken: vi.fn(),
  clearAccessToken: vi.fn(),
  logout: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/core/query/queryClient", () => ({ clearQueryCache: vi.fn() }));

/** Write to the field the way a password manager does — no React event. */
function autofill(field: HTMLElement, value: string) {
  Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value"
  )!.set!.call(field, value);
}

function submit() {
  fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
}

beforeEach(() => {
  push.mockClear();
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ access: "token" }),
    })
  );
});

// vitest runs without globals, so RTL's automatic cleanup never registers
// and each render would stack another form onto the same document.
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("login form", () => {
  it("sends credentials the browser filled in without telling React", async () => {
    render(<LoginPage />);

    autofill(screen.getByLabelText(/email address/i), "doctor@hospital.pk");
    autofill(screen.getByLabelText(/^password$/i), "correct-horse");

    submit();

    await waitFor(() => expect(fetch).toHaveBeenCalled());
    const body = JSON.parse(
      (fetch as never as ReturnType<typeof vi.fn>).mock.calls[0][1].body
    );
    expect(body).toEqual({
      email: "doctor@hospital.pk",
      password: "correct-horse",
    });
  });

  it("still sends what the user typed", async () => {
    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "typed@hospital.pk" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "typed-password" },
    });

    submit();

    await waitFor(() => expect(fetch).toHaveBeenCalled());
    const body = JSON.parse(
      (fetch as never as ReturnType<typeof vi.fn>).mock.calls[0][1].body
    );
    expect(body.email).toBe("typed@hospital.pk");
    expect(body.password).toBe("typed-password");
  });

  it("asks for the missing field instead of calling the server", async () => {
    render(<LoginPage />);

    autofill(screen.getByLabelText(/email address/i), "doctor@hospital.pk");
    submit();

    expect(
      await screen.findByText(/enter your email and password/i)
    ).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("labels the fields so a password manager files them correctly", () => {
    render(<LoginPage />);

    expect(screen.getByLabelText(/email address/i)).toHaveProperty(
      "autocomplete",
      "username"
    );
    expect(screen.getByLabelText(/^password$/i)).toHaveProperty(
      "autocomplete",
      "current-password"
    );
  });
});

describe("two-step sign-in", () => {
  const CHALLENGE = {
    mfa_required: true,
    mfa_token: "signed-token",
    mfa_methods: ["totp", "recovery_code"],
    expires_in: 300,
  };
  const ok = (body: unknown) => ({
    ok: true,
    status: 200,
    json: async () => body,
  });
  const refused = (status: number, body: unknown) => ({
    ok: false,
    status,
    json: async () => body,
  });

  function typeCredentials() {
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "admin@hospital.pk" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
      target: { value: "pw" },
    });
    submit();
  }
  const sendCode = (value: string) => {
    fireEvent.change(screen.getByLabelText("Authentication code"), {
      target: { value },
    });
    fireEvent.click(screen.getByRole("button", { name: "Verify and sign in" }));
  };
  const lastBody = () => {
    const calls = (fetch as never as ReturnType<typeof vi.fn>).mock.calls;
    return JSON.parse(calls[calls.length - 1][1].body);
  };

  it("asks for the code after the password and only then opens the portal", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(ok(CHALLENGE))
      .mockResolvedValueOnce(
        ok({ access: "token", user: { role_code: "hospital_admin" } })
      );
    vi.stubGlobal("fetch", fetchFn);

    render(<LoginPage />);
    typeCredentials();

    expect(await screen.findByText("Two-step sign-in")).toBeTruthy();
    expect(push).not.toHaveBeenCalled();

    sendCode("492039");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard"));
    expect(fetchFn.mock.calls[1][0]).toMatch(/\/api\/auth\/mfa\/verify\/$/);
    expect(lastBody()).toEqual({ mfa_token: "signed-token", code: "492039" });
  });

  it("turns an NGO account away from the hospital door, saying where to go (review batch 41)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        ok({
          access: "token",
          user: { role_code: "ngo_admin", portal: "ngo" },
        })
      )
    );
    render(<LoginPage />);
    typeCredentials();
    expect(await screen.findByText(/This is an NGO account/)).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });

  it("turns an app-only account away from the web portal (review batch 41)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        ok({
          access: "token",
          user: { role_code: "patient", portal: "patient_app" },
        })
      )
    );
    render(<LoginPage />);
    typeCredentials();
    expect(
      await screen.findByText(/signs in on the MomCare mobile app/)
    ).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });

  it("shows the server's words for a wrong code, and stays on the step", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(ok(CHALLENGE))
        .mockResolvedValueOnce(
          refused(400, {
            detail: "That code is not valid.",
            code: "invalid_code",
          })
        )
    );
    render(<LoginPage />);
    typeCredentials();
    await screen.findByText("Two-step sign-in");
    sendCode("000000");
    expect(await screen.findByText("That code is not valid.")).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });

  it("goes back to the password when the sign-in has expired", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(ok(CHALLENGE))
        .mockResolvedValueOnce(
          refused(401, {
            detail:
              "This sign-in has expired or was already used. Enter your password again.",
            code: "mfa_token_invalid",
          })
        )
    );
    render(<LoginPage />);
    typeCredentials();
    await screen.findByText("Two-step sign-in");
    sendCode("492039");
    expect(await screen.findByText(/Enter your password again/)).toBeTruthy();
    expect(screen.getByLabelText(/^password$/i)).toBeTruthy();
  });
});
