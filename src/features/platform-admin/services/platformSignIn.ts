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

  if (!res.ok) throw new Error(PLATFORM_SIGN_IN_ERROR);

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
