import { API_BASE } from "@/core/api/apiBase";

/**
 * NGO "forgot password" and invitation links, on the platform's shared auth
 * endpoints (`forgot-password`, `verify-reset-token`, `reset-password`). An NGO
 * admin created at approval receives the same kind of link as a first-time
 * sign-in, so the same two pages serve both.
 */
export type NgoResetErrorKind =
  "rate_limit" | "dead_link" | "weak_password" | "network";

export class NgoResetError extends Error {
  constructor(
    message: string,
    readonly kind: NgoResetErrorKind
  ) {
    super(message);
  }
}

const NETWORK = "Could not connect to the server. Check your connection.";

/** The first readable message in a DRF error body (string, list or keyed lists). */
function firstMessage(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value;
  if (Array.isArray(value)) {
    for (const v of value) {
      const m = firstMessage(v);
      if (m) return m;
    }
    return null;
  }
  if (value && typeof value === "object") {
    for (const v of Object.values(value)) {
      const m = firstMessage(v);
      if (m) return m;
    }
  }
  return null;
}

async function post(path: string, body: unknown) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    return { res, data };
  } catch {
    throw new NgoResetError(NETWORK, "network");
  }
}

/**
 * Asks for a link. The server answers the same whether or not the address has
 * an account, and so does this: nothing here can reveal which NGOs use MomCare.
 */
export async function requestNgoPasswordReset(email: string): Promise<void> {
  const { res, data } = await post("/api/auth/forgot-password/", { email });
  if (res.status === 429) {
    throw new NgoResetError(
      "Too many attempts. Wait a minute and try again.",
      "rate_limit"
    );
  }
  if (!res.ok) {
    throw new NgoResetError(
      firstMessage(data?.detail) ??
        "Could not send the link. Please try again.",
      "network"
    );
  }
}

export async function verifyNgoResetToken(
  uid: string,
  token: string
): Promise<void> {
  const { res, data } = await post("/api/auth/verify-reset-token/", {
    uid,
    token,
  });
  if (!res.ok) {
    throw new NgoResetError(
      firstMessage(data?.detail) ??
        "This reset link is not valid. It may have expired or already been used.",
      "dead_link"
    );
  }
}

/** The password rules live on the server; its own wording is shown as written. */
export async function resetNgoPassword(
  uid: string,
  token: string,
  newPassword: string
): Promise<void> {
  const { res, data } = await post("/api/auth/reset-password/", {
    uid,
    token,
    new_password: newPassword,
  });
  if (res.ok) return;
  const detail =
    firstMessage(data?.detail) ??
    firstMessage(data?.new_password) ??
    firstMessage(data?.non_field_errors);
  if (detail && /link/i.test(detail))
    throw new NgoResetError(detail, "dead_link");
  throw new NgoResetError(
    detail ?? "Could not set your password. Please try again.",
    "weak_password"
  );
}
