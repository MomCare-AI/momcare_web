export const fmtDate = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

export const fmtDateTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString() : "—";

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
