/**
 * The wording version a coordinator records when she notes a consent change by
 * phone or in person. It mirrors the backend's
 * `MOMCARE_COMMUNITY_CONSENT_TEXT_VERSIONS` (last entry = current). The portal has
 * no endpoint that names the current version, so a stale value is refused by the
 * server with a message naming the right one, and shown as sent.
 */
export const CONSENT_TEXT_VERSION = "2026-12-04";

export const PURPOSE_LABEL = {
  community_outreach: "Keep her details and record home visits",
  home_location: "Keep the location of her home",
} as const;

export const METHOD_LABEL = {
  verbal: "She said so (verbal)",
  signed: "Signed form",
  thumbprint: "Thumbprint",
} as const;

export const URGENCY_LABEL = {
  emergency: "Emergency",
  urgent: "Urgent",
  routine: "Routine",
} as const;

export const CANCEL_REASONS = [
  ["sent_in_error", "Sent in error"],
  ["she_changed_her_mind", "She changed her mind"],
  ["went_elsewhere", "She went to another facility"],
  ["other", "Other"],
] as const;

/** A woman whose consent was withdrawn has no name on file. */
export const memberName = (m: {
  name: string | null;
  deidentified: boolean;
}) => (m.deidentified ? "Details removed" : m.name || "Unnamed");
