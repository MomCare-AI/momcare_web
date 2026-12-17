import { authFetch } from "@/core/api/authFetch";
import { apiErrorMessage } from "@/features/monitoring/api";

import type {
  AuthSession,
  MfaSetup,
  MfaStatus,
  RecoveryCodes,
  SessionsPage,
  SessionsRevoked,
} from "./types";

/** A refusal from the two-step sign-in endpoints, with the server's own words and `code`. */
export class SecurityApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string
  ) {
    super(message);
  }
}

async function call<T>(
  fullPath: string,
  init: { method?: string; body?: unknown } = {}
): Promise<T> {
  const res = await authFetch(fullPath, {
    method: init.method ?? "GET",
    ...(init.body !== undefined
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(init.body),
        }
      : {}),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new SecurityApiError(
      apiErrorMessage(
        body,
        `Request failed (${res.status}). Please try again.`
      ),
      res.status,
      typeof body?.code === "string" ? body.code : undefined
    );
  }
  return body as T;
}

const request = <T>(
  path: string,
  init: { method?: string; body?: unknown } = {}
) => call<T>(`/api/auth/mfa${path}`, init);

/** Either of the two proofs the server accepts for a sensitive change. */
export type CodeProof = { code: string } | { recoveryCode: string };

const proof = (p: CodeProof) =>
  "code" in p ? { code: p.code } : { recovery_code: p.recoveryCode };

export const sessionsApi = {
  list: (f: { includeRevoked: boolean; page: number }) => {
    const q = new URLSearchParams();
    if (f.includeRevoked) q.set("include_revoked", "true");
    if (f.page > 1) q.set("page", String(f.page));
    const s = q.toString();
    return call<SessionsPage>(`/api/auth/sessions/${s ? `?${s}` : ""}`);
  },
  revoke: (id: string) =>
    call<{ detail: string; session: AuthSession }>(
      `/api/auth/sessions/${id}/revoke/`,
      {
        method: "POST",
      }
    ),
  /** `keepCurrent`: sign out of every OTHER device and stay signed in here. */
  revokeAll: (keepCurrent: boolean) =>
    call<SessionsRevoked>("/api/auth/sessions/revoke-all/", {
      method: "POST",
      body: { keep_current: keepCurrent },
    }),
};

export const securityApi = {
  status: () => request<MfaStatus>("/"),
  start: () => request<MfaSetup>("/setup/", { method: "POST" }),
  confirm: (code: string, password: string) =>
    request<RecoveryCodes & { enabled: boolean }>("/confirm/", {
      method: "POST",
      body: { code, password },
    }),
  newRecoveryCodes: (code: string) =>
    request<RecoveryCodes>("/recovery-codes/", {
      method: "POST",
      body: { code },
    }),
  disable: (password: string, p: CodeProof) =>
    request<{ enabled: false; detail?: string }>("/disable/", {
      method: "POST",
      body: { password, ...proof(p) },
    }),
};
