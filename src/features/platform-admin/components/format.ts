// A date-only value ("2026-12-31") is a calendar day, not a moment: read as
// UTC midnight and shown in a zone west of UTC it became 30 Dec (review batch 46).
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** en-GB writes September as "Sept"; every month here has three letters. */
const short = (words: string) => words.replace("Sept", "Sep");

export const fmtDate = (iso: string | null | undefined) =>
  iso
    ? short(
        new Date(iso).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
          ...(DATE_ONLY.test(iso) ? { timeZone: "UTC" } : {}),
        })
      )
    : "—";

/** "22 Dec 2026, 14:05", in the reader's own zone. */
export const fmtDateTime = (iso: string | null | undefined) =>
  iso
    ? short(
        new Date(iso).toLocaleString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      )
    : "—";

export const num = (n: number) => n.toLocaleString("en-US");

/** 35202-1234567-1 -> 35202-*******-1, so a screenshot of the page does not carry the full number. */
export const maskCnic = (cnic: string) =>
  /^\d{5}-\d{7}-\d$/.test(cnic)
    ? `${cnic.slice(0, 5)}-*******-${cnic.slice(-1)}`
    : "••••••••";

/** "Email sent", "Email queued", "Email failed", or nothing when no email went out. */
export const emailLabel = (status: string | null | undefined) =>
  status === "sent"
    ? "Email sent"
    : status === "queued"
      ? "Email queued"
      : status === "failed"
        ? "Email failed"
        : "";

/** A closing sentence for a decision notice, led by a space; empty when no email went out. */
export const emailOutcome = (status: string | null | undefined) =>
  status === "sent" || status === "queued"
    ? " The applicant was emailed."
    : status === "failed"
      ? " The email to the applicant could not be sent."
      : "";

/** Any national ID keeps only its last character visible, so a screenshot does not carry it. */
export const maskNationalId = (id: string) =>
  /^\d{5}-\d{7}-\d$/.test(id)
    ? maskCnic(id)
    : id.length > 2
      ? `${"•".repeat(id.length - 1)}${id.slice(-1)}`
      : "••••";
