import { API_BASE } from "@/core/api/apiBase";
import { clearAccessToken, logout, setAccessToken } from "@/core/api/authFetch";
import {
  mfaChallengeFrom,
  verifyMfa,
  type MfaChallenge,
  type MfaInput,
} from "@/core/api/mfa";
import { clearQueryCache } from "@/core/query/queryClient";

/** One message for every failure that is not a network error, so the form
 *  never says whether an account exists or what role it holds. */
export const PLATFORM_SIGN_IN_ERROR = "Invalid email or password.";

export type PlatformSignIn =
  | { status: "signed_in" }
  /** The account has two-step sign-in on: a code finishes it. */
  | { status: "mfa_required"; challenge: MfaChallenge };

/**
 * Keeps the session only for a `platform_admin`. Any other account that
 * authenticated is signed straight back out — the session the server just
 * opened is revoked, not merely forgotten — and gets the same message as a
 * wrong password.
 */
async function accept(data: {
  access?: string;
  user?: { role_code?: string };
}): Promise<void> {
  if (!data?.access) throw new Error(PLATFORM_SIGN_IN_ERROR);
  if (data.user?.role_code !== "platform_admin") {
    // Open just long enough to revoke the refresh cookie the server set.
    setAccessToken(data.access);
    await logout();
    clearAccessToken();
    throw new Error(PLATFORM_SIGN_IN_ERROR);
  }
  clearQueryCache();
  setAccessToken(data.access);
}

/**
 * The message for a refused sign-in. A wrong password stays the generic line,
 * but two refusals are not about the password and say nothing about who has an
 * account, so their own words are shown: a locked account (429, the same answer
 * for an address with no account) and a network outside the admin IP
 * allow-list (403 `ip_not_allowed`). Before, both read "Invalid email or
 * password.", which sent an admin to retry or reset a correct password.
 */
export function platformRefusal(status: number, data: unknown): string {
  const body = (data ?? {}) as { detail?: unknown; code?: unknown };
  const detail =
    typeof body.detail === "string" && body.detail ? body.detail : null;
  if (status === 429)
    return detail ?? "Too many attempts. Please wait a moment and try again.";
  if (status === 403 && body.code === "ip_not_allowed") {
    return detail ?? "The platform console cannot be used from this network.";
  }
  return PLATFORM_SIGN_IN_ERROR;
}

/**
 * Sign in to the platform console.
 *
 * Uses the same API login as everyone else; what makes this the "platform"
 * door is that it only keeps the session for a `platform_admin`.
 */
export async function signInPlatformAdmin(
  email: string,
  password: string
): Promise<PlatformSignIn> {
  const res = await fetch(`${API_BASE}/api/auth/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => null);

  if (!res.ok) throw new Error(platformRefusal(res.status, data));

  const challenge = mfaChallengeFrom(data);
  if (challenge) return { status: "mfa_required", challenge };

  await accept(data);
  return { status: "signed_in" };
}

/** The second step: the app's code (or a recovery code) finishes the sign-in. */
export async function completePlatformMfa(
  challenge: MfaChallenge,
  input: MfaInput
): Promise<void> {
  await accept(
    (await verifyMfa(challenge, input)) as Parameters<typeof accept>[0]
  );
}
