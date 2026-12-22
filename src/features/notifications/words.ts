import type { NotificationTarget } from "./types";

/**
 * Where a notification leads, when the server's target names something the portal can open.
 * Targets that only carry an id the portal cannot turn into a page (an OCR extraction, a care plan) lead nowhere.
 */
export function targetHref(
  t: NotificationTarget | null,
  type?: string
): string | null {
  if (!t) return null;
  // A care message notice names her (target `patient`): it opens her conversation, not her record.
  if (t.kind === "patient" && type?.startsWith("care_message"))
    return `/dashboard/messages/${t.id}`;
  switch (t.kind) {
    case "alert":
      return "/dashboard/alerts";
    case "lab_review":
      return `/dashboard/labs/${t.id}`;
    case "patient":
      return `/dashboard/patients/${t.id}`;
    case "device":
      return "/dashboard/devices";
    case "appointment":
      return "/dashboard/appointments";
    case "symptom_report":
      return "/dashboard/symptoms";
    case "task":
      return "/dashboard/tasks";
    case "handover":
      return "/dashboard/tasks?tab=handovers";
    case "patient_transfer":
      return "/dashboard/transfers";
    case "import_job":
      return "/dashboard/bulk-import";
    case "emergency":
      return `/dashboard/emergencies?case=${t.id}`;
    // Review batch 43: these four reached the inbox with no way to open them.
    case "join_request":
      return "/dashboard?tab=requests";
    case "community_referral":
      return "/dashboard/community-referrals";
    case "support_ticket":
      return "/dashboard/support";
    case "invoice":
      return "/dashboard/billing";
    default:
      return null;
  }
}

export const TARGET_WORDS: Record<string, string> = {
  alert: "Open alerts",
  lab_review: "Open the lab report",
  patient: "Open the patient",
  device: "Open devices",
  appointment: "Open appointments",
  symptom_report: "Open symptom reports",
  task: "Open the tasks",
  handover: "Open the handover",
  patient_transfer: "Open transfers",
  import_job: "Open bulk onboarding",
  emergency: "Open the emergency",
  join_request: "Open join requests",
  community_referral: "Open community referrals",
  support_ticket: "Open the support desk",
  invoice: "Open billing",
};
