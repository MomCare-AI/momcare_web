import { API_BASE } from "@/core/api/apiBase";
import {
  SessionExpiredError,
  authJson,
  clearAccessToken,
  logout,
  setAccessToken,
} from "@/core/api/authFetch";
import {
  mfaChallengeFrom,
  verifyMfa,
  type MfaChallenge,
  type MfaInput,
} from "@/core/api/mfa";
import { clearQueryCache } from "@/core/query/queryClient";

import type { NgoSession } from "../types";

/**
 * NGO sign-in on the platform's one login endpoint. The account's `portal`
 * says which web app it belongs in: only `ngo` is admitted here, so a hospital
 * or platform account typing into this form gets the same answer as a wrong
 * password and the session the server just opened is closed again.
 */
export class NgoAuthError extends Error {}

const WRONG = "Invalid business email or password.";

interface NgoUserPayload {
  id?: string;
  email: string;
  first_name?: string;
  last_name?: string;
  role_code?: string;
  portal?: string;
  ngo_id?: string;
  ngo_name?: string | null;
  ngo_badge?: string | null;
}

export function sessionFromUser(user: NgoUserPayload): NgoSession {
  const name = `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim();
  return {
    userId: user.id ?? "",
    email: user.email,
    organizationName: user.ngo_name ?? "Your organisation",
    displayName: name || user.email,
    roleCode: user.role_code ?? "",
    badge: user.ngo_badge ?? null,
  };
}

export type NgoSignIn =
  | { status: "signed_in"; session: NgoSession }
  /** The account has two-step sign-in on: a code finishes it. */
  | { status: "mfa_required"; challenge: MfaChallenge };

/** Keeps the session only for an NGO account; any other is signed straight back out. */
async function accept(data: {
  access?: string;
  user?: NgoUserPayload & { portal?: string };
}): Promise<NgoSession> {
  if (!data?.access || data.user?.portal !== "ngo") {
    if (data?.access) {
      setAccessToken(data.access);
      await logout();
      clearAccessToken();
    }
    throw new NgoAuthError(WRONG);
  }
  clearQueryCache();
  setAccessToken(data.access);
  return sessionFromUser(data.user);
}

export async function signInNgo(
  email: string,
  password: string
): Promise<NgoSignIn> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/auth/login/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    });
  } catch {
    throw new NgoAuthError(
      "Could not connect to the server. Check your connection."
    );
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 429) {
      throw new NgoAuthError(
        "Too many attempts. Wait a few minutes and try again."
      );
    }
    // A suspended or rejected organisation is told so; anything else is the
    // server's own deliberately uniform "wrong credentials" answer.
    throw new NgoAuthError(
      res.status === 403 && typeof data?.detail === "string"
        ? data.detail
        : WRONG
    );
  }
  const challenge = mfaChallengeFrom(data);
  if (challenge) return { status: "mfa_required", challenge };
  return { status: "signed_in", session: await accept(data) };
}

/** The second step: the app's code (or a recovery code) finishes the sign-in. */
export async function completeNgoMfa(
  challenge: MfaChallenge,
  input: MfaInput
): Promise<NgoSession> {
  return accept(
    (await verifyMfa(challenge, input)) as Parameters<typeof accept>[0]
  );
}

/** The signed-in NGO account, or null when there is none (or it is not an NGO's). */
export async function fetchNgoSession(): Promise<NgoSession | null> {
  try {
    const user = await authJson<NgoUserPayload>("/api/auth/me/");
    return user.portal === "ngo" ? sessionFromUser(user) : null;
  } catch (err) {
    if (err instanceof SessionExpiredError) return null;
    throw err;
  }
}

/** Ends the session on the server, then forgets everything this tab holds. */
export async function signOutNgo(): Promise<void> {
  await logout();
  clearAccessToken();
  clearQueryCache();
}
