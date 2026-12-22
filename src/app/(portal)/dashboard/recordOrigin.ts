import { pageHeadFor } from "./hubs";

/** A patient's own record (not the list, and not the enrolment form). */
export function isRecordPath(path: string): boolean {
  return (
    /^\/dashboard\/patients\/[^/]+$/.test(path) &&
    path !== "/dashboard/patients/new"
  );
}

/**
 * The record a page was opened from, carried from one address to the next.
 *
 * A page reached from a patient's record (a lab report, a conversation)
 * belongs to her while it is open: the sidebar keeps Patients lit and Back
 * says it goes to her record. Opening any section's own page, or her record
 * itself, ends that. A page opened from such a page keeps the same record.
 */
export function nextRecordOrigin(
  previous: string,
  origin: string | null,
  next: string
): string | null {
  if (next === previous) return origin;
  if (isRecordPath(next)) return null;
  // A section's own page, or a page outside every section (Settings).
  if (!pageHeadFor(next).back) return null;
  if (isRecordPath(previous)) return previous;
  return origin;
}

// The record's own address with its open page (?tab=), as it last stood.
let lastRecordUrl: string | null = null;

/** Called by the record whenever its open page changes. */
export function rememberRecordUrl(url: string): void {
  lastRecordUrl = url;
}

/** Her record's address, on the page that was open when she was left. */
export function recordUrlFor(path: string): string {
  return lastRecordUrl && lastRecordUrl.split("?")[0] === path
    ? lastRecordUrl
    : path;
}
