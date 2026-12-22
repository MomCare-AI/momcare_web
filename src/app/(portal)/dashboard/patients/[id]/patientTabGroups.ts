/**
 * The patient record's pages, grouped. There are 23 pages; in one row they ran
 * off the screen, so the record shows six groups and, under the open group,
 * only its own pages. This file is the one place the grouping lives: each page
 * keeps its own `?tab=` value, so links, notifications and bookmarks still land
 * on the same page, and the group is worked out from the page.
 */

export type PatientTab =
  | "overview"
  | "readings"
  | "risk"
  | "pregnancy"
  | "visits"
  | "reminders"
  | "postnatal"
  | "mood"
  | "printouts"
  | "careplan"
  | "notes"
  | "devices"
  | "documents"
  | "consents"
  | "labs"
  | "appointments"
  | "symptoms"
  | "medicines"
  | "nutrition"
  | "companion"
  | "instructions"
  | "messages"
  | "history";

export interface PatientTabPage {
  id: PatientTab;
  label: string;
  /** Shown to clinicians only (screening answers are not for administrators). */
  clinicianOnly?: boolean;
}

export interface PatientTabGroup {
  id: string;
  label: string;
  pages: PatientTabPage[];
}

export const PATIENT_TAB_GROUPS: PatientTabGroup[] = [
  {
    id: "overview",
    label: "Overview",
    pages: [{ id: "overview", label: "Overview" }],
  },
  {
    id: "monitoring",
    label: "Monitoring",
    pages: [
      { id: "readings", label: "Readings" },
      { id: "risk", label: "Risk" },
      { id: "devices", label: "Devices" },
      { id: "symptoms", label: "Symptoms" },
    ],
  },
  {
    id: "pregnancy-care",
    label: "Pregnancy care",
    pages: [
      { id: "pregnancy", label: "Pregnancy" },
      { id: "visits", label: "Visits" },
      { id: "reminders", label: "Reminders" },
      { id: "careplan", label: "Care Plan" },
      { id: "medicines", label: "Medicines" },
      { id: "nutrition", label: "Food log" },
    ],
  },
  {
    id: "birth",
    label: "Birth & after",
    pages: [
      { id: "postnatal", label: "Birth & postnatal" },
      { id: "companion", label: "Birth plan & logs" },
      { id: "mood", label: "Mood screening", clinicianOnly: true },
    ],
  },
  {
    id: "records",
    label: "Records",
    pages: [
      { id: "labs", label: "Lab reports" },
      { id: "documents", label: "Documents" },
      { id: "notes", label: "Clinical Notes" },
      { id: "instructions", label: "Instructions" },
      { id: "printouts", label: "Printouts" },
    ],
  },
  {
    id: "coordination",
    label: "Coordination",
    pages: [
      { id: "appointments", label: "Appointments" },
      { id: "messages", label: "Messages" },
      { id: "consents", label: "Consents & contacts" },
      { id: "history", label: "History" },
    ],
  },
];

export interface PatientTabContext {
  isClinician: boolean;
}

export const ALL_PATIENT_TABS: PatientTab[] = PATIENT_TAB_GROUPS.flatMap((g) =>
  g.pages.map((p) => p.id)
);

export const isPatientTab = (value: string | null): value is PatientTab =>
  value !== null && (ALL_PATIENT_TABS as string[]).includes(value);

/** The page a `?tab=` value asks for; the overview when it names none. */
export function tabFromAddress(value: string | null): PatientTab {
  return isPatientTab(value) ? value : "overview";
}

/** The pages this person may open in a group, in the order they are shown. */
export function visiblePages(
  group: PatientTabGroup,
  ctx: PatientTabContext
): PatientTabPage[] {
  return group.pages.filter((p) => !p.clinicianOnly || ctx.isClinician);
}

/** Groups with at least one page this person may open. */
export function visibleGroups(ctx: PatientTabContext): PatientTabGroup[] {
  return PATIENT_TAB_GROUPS.filter((g) => visiblePages(g, ctx).length > 0);
}

export function groupOf(tab: PatientTab): PatientTabGroup {
  // Every page is in exactly one group (tested), so this always finds one.
  return PATIENT_TAB_GROUPS.find((g) => g.pages.some((p) => p.id === tab))!;
}
