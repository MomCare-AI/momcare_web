/** The wording and small checks the two-step sign-in screens share, so each portal says the same things. */

/** The secret in groups of four, which is how an authenticator app shows it. */
export const groupedSecret = (secret: string) =>
  secret.replace(/(.{4})/g, "$1 ").trim();

/** "5 Mar 2026", or nothing when there is no date. */
export const confirmedOn = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

/** The six digits the app shows, spaces ignored, or null when what was typed is not six digits. */
export function appCode(typed: string): string | null {
  const digits = typed.replace(/\s+/g, "");
  return /^\d{6}$/.test(digits) ? digits : null;
}

/** What to send for a sensitive change: a recovery code as typed, or the app's six digits; null when neither is there. */
export function proofFrom(
  typed: string,
  recovery: boolean
): { recoveryCode: string } | { code: string } | null {
  if (recovery) {
    const value = typed.trim();
    return value ? { recoveryCode: value } : null;
  }
  const code = appCode(typed);
  return code ? { code } : null;
}

export const NEED_APP_CODE =
  "Enter the 6-digit code from your authenticator app.";
export const NEED_RECOVERY_CODE = "Enter one of your recovery codes.";
export const NEED_PASSWORD = "Enter your password.";

/** True when so few recovery codes are left that a person should get new ones. */
export const runningLow = (remaining: number) => remaining <= 2;

export const messageOf = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong.";
