import { apiUrl } from "@/core/api/apiBase";
import type { PresenceConfirmed, PresenceLook, PresenceOutcome } from "./types";
import {
  DEAD_FALLBACK,
  NETWORK_PROBLEM,
  SOMETHING_WRONG,
  TOO_MANY,
  deadStateOf,
} from "./words";

const PATH = "/api/public/acknowledge-presence/";

/**
 * A plain fetch, never the signed-in one: a family member has no account on this page, and a sign-in
 * attempt (a refresh, a redirect to the login) would be wrong for someone who opened an email link.
 */
async function call<T>(
  url: string,
  init: RequestInit
): Promise<PresenceOutcome<T>> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, credentials: "omit" });
  } catch {
    return { kind: "retry", message: NETWORK_PROBLEM };
  }
  const body = (await res.json().catch(() => null)) as
    (Record<string, unknown> & { detail?: unknown }) | null;
  if (res.ok) return { kind: "ok", data: body as T };
  const dead = deadStateOf(res.status);
  if (dead) {
    const sentence = typeof body?.detail === "string" ? body.detail.trim() : "";
    return {
      kind: "dead",
      state: dead,
      message: sentence || DEAD_FALLBACK[dead],
    };
  }
  if (res.status === 429) return { kind: "retry", message: TOO_MANY };
  return { kind: "retry", message: SOMETHING_WRONG };
}

/** Looks at the link without using it: mail scanners open links too, so this never burns it. */
export function lookAtLink(
  token: string
): Promise<PresenceOutcome<PresenceLook>> {
  return call<PresenceLook>(
    `${apiUrl(PATH)}?token=${encodeURIComponent(token)}`,
    {
      method: "GET",
    }
  );
}

/** Uses the link, once. */
export function confirmPresence(
  token: string
): Promise<PresenceOutcome<PresenceConfirmed>> {
  return call<PresenceConfirmed>(apiUrl(PATH), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
}
