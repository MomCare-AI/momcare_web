import type { Rule } from "@/shared/lib/validation";
import {
  checkEmail,
  checkPersonName,
  checkPhone,
} from "@/shared/lib/validation";

import type {
  ConsentChange,
  ConsentInput,
  ConsentPurpose,
  ConsentStatus,
  ContactChanges,
  ContactInput,
  EmergencyContact,
  RecordedVia,
  Recorder,
} from "./types";

export const NOTE_MAX = 500;
export const REASON_MAX = 500;
export const MAX_CONTACTS = 5;

/** What each consent lets the platform do, in words a nurse can read to her. */
export const PURPOSES: { value: ConsentPurpose; help: string }[] = [
  {
    value: "family_alerts",
    help: "Lets one email go to her emergency contacts who have an email address when a High alert is raised.",
  },
  {
    value: "ngo_band_programme",
    help: "Lets an NGO see her name, area and note on a band application, and lend her a band.",
  },
  {
    value: "emergency_location",
    help: "Lets her location be shared with an ambulance team when a hospital asks for one.",
  },
  {
    value: "document_storage",
    help: "Lets her uploaded documents be stored on her record.",
  },
  {
    value: "ai_meal_recognition",
    help: "Lets her meal photos be read by an AI model to suggest what she ate.",
  },
];

export const helpFor = (p: ConsentPurpose) =>
  PURPOSES.find((x) => x.value === p)?.help ?? "";

export const STATUS_LABEL: Record<ConsentStatus, string> = {
  granted: "Agreed",
  withdrawn: "Withdrawn",
  not_recorded: "Not asked yet",
};

export const STATUS_BADGE: Record<ConsentStatus, string> = {
  granted: "mc-badge-stable",
  withdrawn: "mc-badge-high",
  not_recorded: "mc-badge-neutral",
};

export const NOT_RECORDED_TEXT =
  "Never asked counts as no: the feature stays off until she agrees.";

const ROLE_LABEL: Record<string, string> = {
  hospital_admin: "Hospital admin",
  provider: "Provider",
  nurse: "Nurse",
  care_manager: "Care manager",
  patient: "Patient",
};

/** "In her app" or "Recorded by Sana Malik (Nurse)". */
export function recordedText(
  via: RecordedVia | null,
  by: Recorder | null
): string {
  if (via === "patient_app") return "She answered in her app";
  if (!by) return via === "staff" ? "Recorded by staff" : "";
  const role = ROLE_LABEL[by.role_code];
  return `Recorded by ${by.name}${role ? ` (${role})` : ""}`;
}

export function consentProblem(status: string, note: string): string | null {
  if (status !== "granted" && status !== "withdrawn")
    return "Choose what she answered.";
  if (note.length > NOTE_MAX)
    return `The note is at most ${NOTE_MAX} characters.`;
  return null;
}

export function buildConsent(
  purpose: ConsentPurpose,
  status: "granted" | "withdrawn",
  note: string
): ConsentInput {
  const out: ConsentInput = { purpose, status };
  if (note.trim()) out.note = note.trim();
  return out;
}

/** What was done, in a sentence: a repeat of the same answer changes nothing and is said so. */
export function consentResultText(c: ConsentChange): string {
  if (!c.changed)
    return `${c.label}: this was already recorded, so nothing changed.`;
  return c.status === "granted"
    ? `${c.label}: she agreed. It is now on her record.`
    : `${c.label}: she withdrew. It is now on her record.`;
}

export const historyChangeText = (status: string, previous: string) =>
  previous
    ? `${STATUS_LABEL[previous as ConsentStatus] ?? previous} → ${STATUS_LABEL[status as ConsentStatus] ?? status}`
    : `First answer: ${STATUS_LABEL[status as ConsentStatus] ?? status}`;

// ── Emergency contacts ───────────────────────────────────────────────────────

export interface ContactForm {
  name: string;
  relation: string;
  phone: string;
  email: string;
  primary: boolean;
}

export const emptyContact = (): ContactForm => ({
  name: "",
  relation: "",
  phone: "",
  email: "",
  primary: false,
});

export const contactFormFrom = (c: EmergencyContact): ContactForm => ({
  name: c.name,
  relation: c.relation,
  phone: c.phone,
  email: c.email,
  primary: c.is_primary,
});

/** The first problem with a contact, as `{field: message}`; empty when it is fine. */
export function contactProblems(f: ContactForm): Record<string, Rule> {
  const out: Record<string, Rule> = {
    name: checkPersonName(f.name, "Name"),
    relation: checkPersonName(f.relation, "Relation"),
    phone: checkPhone(f.phone, "Phone number", { required: true }),
    email: checkEmail(f.email, "Email", { required: false }),
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v));
}

export function buildContact(f: ContactForm): ContactInput {
  const out: ContactInput = {
    name: f.name.trim(),
    relation: f.relation.trim(),
    phone: f.phone.trim(),
  };
  if (f.email.trim()) out.email = f.email.trim();
  if (f.primary) out.is_primary = true;
  return out;
}

/**
 * Only what changed. The primary mark is sent only to take it (the server refuses to remove it from the
 * primary: choose another contact instead), and a cleared email is sent as blank.
 */
export function contactChanges(
  f: ContactForm,
  c: EmergencyContact
): ContactChanges {
  const out: ContactChanges = {};
  if (f.name.trim() !== c.name) out.name = f.name.trim();
  if (f.relation.trim() !== c.relation) out.relation = f.relation.trim();
  if (f.phone.trim() !== c.phone) out.phone = f.phone.trim();
  if (f.email.trim() !== c.email) out.email = f.email.trim();
  if (f.primary && !c.is_primary) out.is_primary = true;
  return out;
}

export const canRemoveContact = (contacts: EmergencyContact[]) =>
  contacts.length > 1;
export const canAddContact = (contacts: EmergencyContact[]) =>
  contacts.length < MAX_CONTACTS;

// ── Deactivation ─────────────────────────────────────────────────────────────

export function reasonProblem(reason: string): string | null {
  return reason.length > REASON_MAX
    ? `The reason is at most ${REASON_MAX} characters.`
    : null;
}

export const buildDeactivation = (reason: string) =>
  reason.trim() ? { reason: reason.trim() } : {};

export const purposeLabel = (
  purpose: ConsentPurpose,
  labels: { purpose: ConsentPurpose; label: string }[]
) => labels.find((l) => l.purpose === purpose)?.label ?? purpose;
