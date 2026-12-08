import { API_BASE } from "./apiBase";

/**
 * Two-step sign-in. When an account has an authenticator app turned on, the
 * password step answers `{ mfa_required: true, mfa_token }` instead of tokens;
 * the token (signed, single use, 5 minutes) plus a code finishes the sign-in
 * at `/api/auth/mfa/verify/`, which answers exactly like a normal login.
 */
export interface MfaChallenge {
  token: string;
  /** Seconds the server keeps the token valid. */
  expiresIn: number;
}

/** What the person typed: the app's 6-digit code, or one of their recovery codes. */
export type MfaInput = { code: string } | { recoveryCode: string };

/** The challenge in a login answer, or null when the answer is a normal sign-in. */
export function mfaChallengeFrom(data: unknown): MfaChallenge | null {
  const d = data as {
    mfa_required?: unknown;
    mfa_token?: unknown;
    expires_in?: unknown;
  } | null;
  if (d?.mfa_required === true && typeof d.mfa_token === "string") {
    return {
      token: d.mfa_token,
      expiresIn: typeof d.expires_in === "number" ? d.expires_in : 300,
    };
  }
  return null;
}

export class MfaError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string
  ) {
    super(message);
    this.name = "MfaError";
  }

  /** The token is spent or expired: the password has to be entered again. */
  get restart(): boolean {
    return this.code === "mfa_token_invalid" || this.code === "client_mismatch";
  }
}

/** The login answer (`access`, `user`, …) once the code is accepted; each door reads the parts it needs. */
export async function verifyMfa(
  challenge: MfaChallenge,
  input: MfaInput
): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/auth/mfa/verify/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        mfa_token: challenge.token,
        ...("code" in input
          ? { code: input.code }
          : { recovery_code: input.recoveryCode }),
      }),
    });
  } catch {
    throw new MfaError(
      "Could not connect to the server. Check your connection.",
      0
    );
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new MfaError(
      res.status === 429
        ? typeof data?.detail === "string"
          ? data.detail
          : "Too many attempts. Wait a few minutes and try again."
        : typeof data?.detail === "string"
          ? data.detail
          : "That code is not valid.",
      res.status,
      typeof data?.code === "string" ? data.code : undefined
    );
  }
  return data ?? {};
}
