import type { AuthSession } from "./types";

export const PLATFORM: Record<AuthSession["platform"], string> = {
  android: "Android phone",
  ios: "iPhone",
  web: "Web browser",
  other: "Another device",
};

/** Why a session ended, in words a person understands. Unknown codes are shown as the server sent them. */
export const ENDED_BECAUSE: Record<string, string> = {
  logout: "Signed out",
  revoked_by_user: "You signed it out",
  signed_out_everywhere: "Signed out everywhere",
  password_changed: "Password changed",
  refresh_token_replayed: "Ended for safety: the same sign-in was used twice",
  organization_access_denied: "The organisation's access was stopped",
};

export const endedBecause = (code: string) =>
  code ? (ENDED_BECAUSE[code] ?? code.replace(/_/g, " ")) : "Ended";

/** The device's own name when it gave one, else what kind of device it is. */
export const deviceTitle = (s: AuthSession) =>
  s.device_name.trim() || PLATFORM[s.platform] || "Unknown device";

export const clientWords = (s: AuthSession) =>
  [
    s.device_name.trim() ? PLATFORM[s.platform] : null,
    s.client_type === "mobile" ? "Mobile app" : "Web",
    s.app_version ? `version ${s.app_version}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

export const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "never";
