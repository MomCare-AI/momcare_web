import { afterEach, describe, expect, it, vi } from "vitest";

import { MfaError, mfaChallengeFrom, verifyMfa } from "./mfa";

afterEach(() => vi.unstubAllGlobals());

/** The error a call is expected to fail with. */
const failure = async (call: Promise<unknown>) =>
  (await call.then(
    () => null,
    (e: unknown) => e
  )) as MfaError;

const challenge = { token: "signed", expiresIn: 300 };

function reply(status: number, body: unknown) {
  const fn = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fn);
  return fn;
}

describe("mfaChallengeFrom", () => {
  it("reads the challenge a login answers with instead of tokens", () => {
    expect(
      mfaChallengeFrom({
        mfa_required: true,
        mfa_token: "abc",
        mfa_methods: ["totp"],
        expires_in: 120,
      })
    ).toEqual({ token: "abc", expiresIn: 120 });
  });

  it("is null for a normal sign-in, and for anything without a token", () => {
    expect(mfaChallengeFrom({ access: "t", user: {} })).toBeNull();
    expect(mfaChallengeFrom({ mfa_required: true })).toBeNull();
    expect(
      mfaChallengeFrom({ mfa_required: false, mfa_token: "x" })
    ).toBeNull();
    expect(mfaChallengeFrom(null)).toBeNull();
  });
});

describe("verifyMfa", () => {
  it("posts the token with the app's code, to the verify endpoint", async () => {
    const fetchFn = reply(200, { access: "t" });
    expect(await verifyMfa(challenge, { code: "492039" })).toEqual({
      access: "t",
    });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(new URL(url, "http://x").pathname).toBe("/api/auth/mfa/verify/");
    expect(init.credentials).toBe("include");
    expect(JSON.parse(String(init.body))).toEqual({
      mfa_token: "signed",
      code: "492039",
    });
  });

  it("sends a recovery code as recovery_code, never as code", async () => {
    const fetchFn = reply(200, { access: "t" });
    await verifyMfa(challenge, { recoveryCode: "3f9a-1c2b" });
    const [, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({
      mfa_token: "signed",
      recovery_code: "3f9a-1c2b",
    });
  });

  it("carries the server's words for a wrong code, and does not ask to start over", async () => {
    reply(400, { detail: "That code is not valid.", code: "invalid_code" });
    const err = await failure(verifyMfa(challenge, { code: "000000" }));
    expect(err).toBeInstanceOf(MfaError);
    expect(err.message).toBe("That code is not valid.");
    expect(err.restart).toBe(false);
  });

  it("asks to start over when the token is spent or expired", async () => {
    reply(401, {
      detail:
        "This sign-in has expired or was already used. Enter your password again.",
      code: "mfa_token_invalid",
    });
    const err = await failure(verifyMfa(challenge, { code: "492039" }));
    expect(err.restart).toBe(true);
    expect(err.message).toMatch(/Enter your password again/);
  });

  it("shows the lock-out message the server gives for too many attempts", async () => {
    reply(429, {
      detail:
        "Too many failed sign-in attempts for this account. Try again in 60 seconds.",
      retry_after: 60,
    });
    const err = await failure(verifyMfa(challenge, { code: "000000" }));
    expect(err.status).toBe(429);
    expect(err.message).toMatch(/Try again in 60 seconds/);
  });

  it("says so when the server cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("down")));
    const err = await failure(verifyMfa(challenge, { code: "492039" }));
    expect(err).toBeInstanceOf(MfaError);
    expect(err.message).toMatch(/could not connect/i);
  });
});
