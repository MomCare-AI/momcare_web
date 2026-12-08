import type { DeadState } from "./types";

/** What the page says when the server gave no sentence of its own. */
export const DEAD_FALLBACK: Record<DeadState, string> = {
  used: "This link has already been used. Thank you.",
  expired: "This link has expired. Please contact her care team directly.",
  invalid: "This link is not valid.",
};

export const DEAD_TITLE: Record<DeadState, string> = {
  used: "Already confirmed",
  expired: "This link has expired",
  invalid: "This link is not valid",
};

export const URGENT_HELP =
  "If she needs urgent help, call your local emergency number first.";

export const NETWORK_PROBLEM =
  "We could not reach MomCare. Check your connection and try again.";
export const TOO_MANY = "Too many tries. Please wait a minute and try again.";
export const SOMETHING_WRONG = "Something went wrong. Please try again.";

/** The state of a refused link, from the HTTP status the server used; `null` when it is not one of the three. */
export function deadStateOf(status: number): DeadState | null {
  if (status === 409) return "used";
  if (status === 410) return "expired";
  if (status === 404) return "invalid";
  return null;
}

/** The link's token from the address; blank or missing is no token at all. */
export function tokenFrom(value: string | string[] | null | undefined): string {
  const one = Array.isArray(value) ? value[0] : value;
  return (one ?? "").trim();
}

/** "her" until the server has said a name. */
export function herName(firstName: string | undefined): string {
  const name = (firstName ?? "").trim();
  return name || "her";
}

export function askText(firstName: string | undefined): string {
  const name = (firstName ?? "").trim();
  return name ? `Are you with ${name}?` : "Are you with her?";
}

export function hospitalLine(hospitalName: string | undefined): string {
  const name = (hospitalName ?? "").trim();
  return name
    ? `${name} sent you this because they are worried about her.`
    : "Her care team sent you this because they are worried about her.";
}

export function greeting(contactName: string | undefined): string | null {
  const name = (contactName ?? "").trim();
  return name ? `Hello ${name}.` : null;
}

/** "Recorded at 14:32" in the visitor's own clock; nothing when the server sent no time. */
export function recordedAtText(
  iso: string | null | undefined,
  timeZone?: string
): string | null {
  if (!iso) return null;
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) return null;
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    ...(timeZone ? { timeZone } : {}),
  }).format(when);
  return `Recorded at ${time}`;
}
