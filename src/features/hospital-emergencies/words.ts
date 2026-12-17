import { checkPhone } from "@/shared/lib/validation";

import type {
  CaseSource,
  CaseStatus,
  CaseView,
  EtaBlock,
  HospitalCase,
  RequestInput,
  Severity,
} from "./types";

export const REASON_MAX = 500;
export const NOTE_MAX = 500;
export const MESSAGE_MAX = 2000;
export const ADDRESS_MAX = 255;

export const VIEW_OPTIONS: { value: CaseView; label: string }[] = [
  { value: "open", label: "Open now" },
  { value: "finished", label: "Finished" },
  { value: "all", label: "All" },
];

export const STATUS_BADGE: Record<CaseStatus, string> = {
  requested: "mc-badge mc-badge-medium",
  accepted: "mc-badge mc-badge-info",
  dispatched: "mc-badge mc-badge-info",
  en_route: "mc-badge mc-badge-info",
  arrived: "mc-badge mc-badge-info",
  handed_to_hospital: "mc-badge mc-badge-stable",
  closed: "mc-badge mc-badge-neutral",
  cancelled: "mc-badge mc-badge-neutral",
};

export const SEVERITY_BADGE: Record<Severity, string> = {
  critical: "mc-badge mc-badge-high",
  urgent: "mc-badge mc-badge-medium",
};

export const SEVERITY_OPTIONS: {
  value: Severity;
  label: string;
  help: string;
}[] = [
  {
    value: "urgent",
    label: "Urgent",
    help: "She needs to be moved soon, and is stable for now.",
  },
  {
    value: "critical",
    label: "Critical",
    help: "A life-threatening emergency: the responder is told it is critical.",
  },
];

export const SOURCE_LABEL: Record<CaseSource, string> = {
  sos: "Her SOS from the app",
  clinician_request: "Requested by this hospital",
  ngo_field: "Opened by the NGO from a field referral",
};

const OPEN: CaseStatus[] = [
  "requested",
  "accepted",
  "dispatched",
  "en_route",
  "arrived",
  "handed_to_hospital",
];

export const isOpen = (c: Pick<HospitalCase, "status">) =>
  OPEN.includes(c.status);

/** The hospital may stop any open case, saying why. */
export const canCancel = isOpen;

/** The hospital closes only once she has been handed over to it. */
export const canClose = (c: Pick<HospitalCase, "status">) =>
  c.status === "handed_to_hospital";

/** Her name for the list, or what is said when the case has no patient of this hospital (an NGO's own case). */
export const whoText = (c: Pick<HospitalCase, "patient">) =>
  c.patient?.name ?? "A woman not on this hospital's list";

export function durationText(
  seconds: number | null | undefined
): string | null {
  if (seconds === null || seconds === undefined) return null;
  if (seconds < 60) return "under a minute";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** "Accepted after 4 min · on scene after 18 min": only the steps that have happened. */
export function responseText(r: HospitalCase["response_times"]): string | null {
  const parts: string[] = [];
  const steps: [string, number | null][] = [
    ["accepted", r.seconds_to_accept],
    ["dispatched", r.seconds_to_dispatch],
    ["on scene", r.seconds_to_arrive],
    ["handed over", r.seconds_to_handover],
  ];
  for (const [label, s] of steps) {
    const text = durationText(s);
    if (text) parts.push(`${label} after ${text}`);
  }
  if (parts.length === 0) return null;
  return parts[0].charAt(0).toUpperCase() + parts.join(" · ").slice(1);
}

export function ageText(seconds: number | null | undefined): string | null {
  if (seconds === null || seconds === undefined) return null;
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.round(minutes / 60)} h ago`;
}

/** When the ambulance is expected, in a sentence, or why no time can be given. */
export function etaText(
  c: Pick<HospitalCase, "eta" | "eta_minutes" | "eta_provider" | "status">
): string | null {
  const eta: EtaBlock | null = c.eta;
  if (eta) {
    if (eta.status === "no_position")
      return "The ambulance has not shared its position yet.";
    if (eta.status === "pickup_not_located")
      return "Her location is not on the case, so no arrival time can be worked out.";
    // The NGO may send her to another hospital (review batch 43): name the
    // destination the server measured to, never assume it is this one.
    const elsewhere = eta.destination?.name ?? null;
    if (eta.status === "destination_not_located") {
      return elsewhere
        ? `${elsewhere}'s position is not on record (that hospital's administrator adds it under Locations), so no arrival time can be worked out.`
        : "This hospital's own position is not set (an administrator adds it under Locations), so no arrival time can be worked out.";
    }
    if (eta.status === "ok" && eta.minutes !== null) {
      const where =
        eta.leg === "to_her"
          ? "to reach her"
          : elsewhere
            ? `to reach ${elsewhere}`
            : "to reach this hospital";
      const km =
        eta.distance_km !== null
          ? `, ${Math.round(eta.distance_km * 10) / 10} km away`
          : "";
      const estimate = eta.estimate ? " (an estimate in a straight line)" : "";
      const old = eta.stale
        ? ". The last position is old, so this may be out of date"
        : "";
      return `About ${eta.minutes} min ${where}${km}${estimate}${old}.`;
    }
  }
  if (
    c.eta_minutes !== null &&
    c.status !== "closed" &&
    c.status !== "cancelled"
  )
    return `About ${c.eta_minutes} min, as set by the crew.`;
  return null;
}

/** Why a case was cancelled, and by whom. */
export function cancelText(
  c: Pick<HospitalCase, "cancelled_by" | "cancel_reason">
): string | null {
  if (!c.cancelled_by && !c.cancel_reason) return null;
  const by: Record<string, string> = {
    mother: "her",
    hospital: "this hospital",
    ngo: "the NGO",
    system: "MomCare",
  };
  const who = c.cancelled_by
    ? ` by ${by[c.cancelled_by] ?? c.cancelled_by}`
    : "";
  return `Cancelled${who}${c.cancel_reason ? `: ${c.cancel_reason}` : "."}`;
}

export const SIDE_LABEL: Record<string, string> = {
  mother: "Her app",
  hospital: "Hospital",
  ngo: "NGO",
  system: "MomCare",
};

export const NOTE_SIDE_LABEL: Record<"ngo" | "hospital", string> = {
  ngo: "NGO",
  hospital: "Hospital",
};

// ── The request form ────────────────────────────────────────────────────────

export interface RequestForm {
  severity: Severity | "";
  confirmed: boolean;
  address: string;
  phone: string;
  latitude: string;
  longitude: string;
}

export const emptyRequest = (): RequestForm => ({
  severity: "",
  confirmed: false,
  address: "",
  phone: "",
  latitude: "",
  longitude: "",
});

const inRange = (v: string, min: number, max: number) =>
  v.trim() !== "" &&
  Number.isFinite(Number(v)) &&
  Number(v) >= min &&
  Number(v) <= max;

/** What is wrong before it is sent: the server checks the same things again. `alreadyConsented` = her standing consent is on record. */
export function requestProblems(
  f: RequestForm,
  alreadyConsented: boolean
): Record<string, string> {
  const out: Record<string, string> = {};
  if (!f.severity) out.severity = "Choose how serious it is.";
  if (!alreadyConsented && !f.confirmed)
    out.confirmed =
      "Confirm she agrees to share her location with the ambulance service.";
  const phone = checkPhone(f.phone, "Phone number");
  if (phone) out.phone = phone;
  if (f.address.trim().length > ADDRESS_MAX)
    out.address = `The address must be ${ADDRESS_MAX} characters or fewer.`;
  const hasLat = f.latitude.trim() !== "";
  const hasLng = f.longitude.trim() !== "";
  if (hasLat !== hasLng)
    out.longitude = "Give latitude and longitude together, or neither.";
  else if (hasLat) {
    if (!inRange(f.latitude, -90, 90))
      out.latitude = "Latitude must be between -90 and 90.";
    if (!inRange(f.longitude, -180, 180))
      out.longitude = "Longitude must be between -180 and 180.";
  }
  return out;
}

export function buildRequest(
  f: RequestForm,
  patient: string,
  alert?: string
): RequestInput {
  const out: RequestInput = {
    patient,
    severity: f.severity as Severity,
    consent_confirmed: f.confirmed,
  };
  if (alert) out.alert = alert;
  if (f.address.trim()) out.address = f.address.trim();
  if (f.phone.trim()) out.callback_phone = f.phone.trim();
  if (f.latitude.trim() !== "" && f.longitude.trim() !== "") {
    out.latitude = Number(f.latitude);
    out.longitude = Number(f.longitude);
  }
  return out;
}

export const cancelProblem = (reason: string): string | null => {
  if (!reason.trim()) return "Give a reason for cancelling.";
  return reason.trim().length > REASON_MAX
    ? `Keep it to ${REASON_MAX} characters or fewer.`
    : null;
};

export const closeProblem = (note: string): string | null =>
  note.trim().length > NOTE_MAX
    ? `Keep it to ${NOTE_MAX} characters or fewer.`
    : null;

export const messageProblem = (body: string): string | null => {
  if (!body.trim()) return "Write the note.";
  return body.trim().length > MESSAGE_MAX
    ? `Keep it to ${MESSAGE_MAX} characters or fewer.`
    : null;
};
