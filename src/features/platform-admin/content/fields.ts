import type { HelplineLine, Payload } from "./types";

export type FieldKind =
  "line" | "text" | "int" | "bool" | "date" | "url" | "lines";

export interface FieldSpec {
  name: string;
  label: string;
  kind: FieldKind;
  /** Urdu fields read right to left. */
  rtl?: boolean;
  hint?: string;
}

/** Every field a content kind can carry, in the order they are shown. */
export const FIELD_SPECS: FieldSpec[] = [
  {
    name: "version",
    label: "Version id",
    kind: "line",
    hint: "Letters, digits, dot, dash and underscore, for example 2026-12-10. It must be new for this purpose.",
  },
  { name: "subject", label: "Subject", kind: "line", hint: "One line." },
  { name: "body", label: "Message", kind: "text" },
  { name: "week_from", label: "From week", kind: "int" },
  { name: "week_to", label: "To week", kind: "int" },
  { name: "label_en", label: "Label (English)", kind: "line" },
  { name: "label_ur", label: "Label (Urdu)", kind: "line", rtl: true },
  { name: "title_en", label: "Title (English)", kind: "line" },
  { name: "title_ur", label: "Title (Urdu)", kind: "line", rtl: true },
  { name: "text_en", label: "Text (English)", kind: "text" },
  { name: "text_ur", label: "Text (Urdu)", kind: "text", rtl: true },
  { name: "body_en", label: "Text (English)", kind: "text" },
  { name: "body_ur", label: "Text (Urdu)", kind: "text", rtl: true },
  {
    name: "lines",
    label: "Helpline numbers",
    kind: "lines",
    hint: "One to five. Only numbers confirmed with the service.",
  },
  {
    name: "source_name",
    label: "Source",
    kind: "line",
    hint: "Who said it, so a reader can check.",
  },
  {
    name: "source_url",
    label: "Source link",
    kind: "url",
    hint: "An https:// address.",
  },
  {
    name: "verified_on",
    label: "Confirmed on",
    kind: "date",
    hint: "The day the numbers were confirmed.",
  },
  { name: "order", label: "Order", kind: "int" },
  { name: "active", label: "Shown to women", kind: "bool" },
];

const SPEC_BY_NAME = new Map(FIELD_SPECS.map((s) => [s.name, s]));

export const specFor = (name: string): FieldSpec =>
  SPEC_BY_NAME.get(name) ?? {
    name,
    label: name.charAt(0).toUpperCase() + name.slice(1).replace(/_/g, " "),
    kind: "text",
    rtl: name.endsWith("_ur"),
  };

/**
 * The fields to offer for a key. A danger sign carries labels while an advice
 * line carries text, so those follow the text already there; every other kind
 * offers all of its fields. The recording is uploaded, never typed.
 */
export function editableFields(
  type: string,
  kindFields: string[],
  base: Payload | null,
  audioField = "audio_ur"
): FieldSpec[] {
  const wanted = kindFields.filter((f) => f !== audioField);
  const names =
    type === "danger_sign_text" && base
      ? wanted.filter((f) => f in base)
      : wanted;
  return names
    .map(specFor)
    .sort(
      (a, b) =>
        FIELD_SPECS.findIndex((s) => s.name === a.name) -
        FIELD_SPECS.findIndex((s) => s.name === b.name)
    );
}

export type FormValues = Record<string, string | boolean | HelplineLine[]>;

const emptyLine = (): HelplineLine => ({
  name: "",
  number: "",
  hours: "",
  note: "",
});
export const newHelplineLine = emptyLine;

/** The saved text of a version as what the form boxes show. */
export function toForm(
  specs: FieldSpec[],
  payload: Payload | null
): FormValues {
  const out: FormValues = {};
  for (const s of specs) {
    const v = payload?.[s.name];
    if (s.kind === "bool") out[s.name] = typeof v === "boolean" ? v : true;
    else if (s.kind === "lines")
      out[s.name] =
        Array.isArray(v) && v.length > 0
          ? (v as Partial<HelplineLine>[]).map((l) => ({
              name: String(l.name ?? ""),
              number: String(l.number ?? ""),
              hours: String(l.hours ?? ""),
              note: String(l.note ?? ""),
            }))
          : [emptyLine()];
    else out[s.name] = v === undefined || v === null ? "" : String(v);
  }
  return out;
}

/** What the form boxes hold as the values the server checks. A blank number is left out. */
export function fromForm(specs: FieldSpec[], values: FormValues): Payload {
  const out: Payload = {};
  for (const s of specs) {
    const v = values[s.name];
    if (s.kind === "bool") out[s.name] = v === true;
    else if (s.kind === "int") {
      const text = String(v ?? "").trim();
      if (text !== "") out[s.name] = Number(text);
    } else if (s.kind === "lines") {
      out[s.name] = (v as HelplineLine[])
        .filter(
          (l) =>
            l.name.trim() || l.number.trim() || l.hours.trim() || l.note.trim()
        )
        .map((l) => ({
          name: l.name.trim(),
          number: l.number.trim(),
          ...(l.hours.trim() ? { hours: l.hours.trim() } : {}),
          ...(l.note.trim() ? { note: l.note.trim() } : {}),
        }));
    } else out[s.name] = String(v ?? "").trim();
  }
  return out;
}

/** Only the fields that differ from `base`: the server copies the rest from what is served now. */
export function changedFields(base: Payload | null, next: Payload): Payload {
  if (!base) return next;
  const out: Payload = {};
  for (const [k, v] of Object.entries(next)) {
    if (JSON.stringify(v) !== JSON.stringify(base[k])) out[k] = v;
  }
  return out;
}
