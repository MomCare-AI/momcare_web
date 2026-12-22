import type {
  ApplicationStatus,
  BandEvent,
  BandStatus,
  NgoBand,
  NgoBandApplication,
  NgoBandSummary,
  NgoCounts,
  NgoDashboardSummary,
} from "./types";

/** The API's band, as sent. Only the fields the portal reads are typed. */
export interface ApiBand {
  id: string;
  serial: string;
  batch: string;
  status: BandStatus;
  battery_percent: number | null;
  last_sync_at: string | null;
  holder_name: string | null;
  hospital_name: string | null;
  events?: {
    id: string;
    at: string;
    type: string;
    type_label?: string;
    note: string;
  }[];
}

export function toBand(b: ApiBand): NgoBand {
  const events: BandEvent[] = (b.events ?? []).map((e) => ({
    id: e.id,
    at: e.at,
    type: e.type,
    typeLabel: e.type_label ?? null,
    note: e.note,
  }));
  return {
    id: b.id,
    serial: b.serial,
    batch: b.batch,
    status: b.status,
    batteryPercent: b.battery_percent,
    lastSyncAt: b.last_sync_at,
    holderName: b.holder_name,
    hospitalName: b.hospital_name,
    events,
  };
}

export interface ApiApplication {
  id: string;
  source: "mother_app" | "hospital";
  status: ApplicationStatus;
  requested_at: string;
  applicant_name: string | null;
  area: { label?: string | null } | null;
  hospital_name?: string | null;
  allocated_band_serial: string | null;
}

export function toApplication(a: ApiApplication): NgoBandApplication {
  return {
    id: a.id,
    // Her name and area are withheld by the server once she withdraws consent.
    applicantName: a.applicant_name ?? "Name withheld (consent withdrawn)",
    area: a.area?.label ?? "Area withheld",
    source: a.source,
    requestedAt: a.requested_at,
    status: a.status,
    allocatedBandSerial: a.allocated_band_serial,
  };
}

export interface ApiDashboard {
  band_summary: {
    in_stock: number;
    deployed: number;
    needs_attention: number;
    pending_applications: number;
  };
  /** Bands per status, and `total`. */
  bands?: Partial<Record<BandStatus | "total", number>>;
  applications: {
    pending: number;
    awaiting_band: number;
    approved?: number;
    rejected?: number;
  };
  loans: {
    open: number;
    due_back_this_week: number;
    to_mothers?: number;
    to_hospitals?: number;
  };
  tasks: { open: number; overdue: number; unassigned?: number };
  members: { active: number; invites_pending: number };
  emergencies?: { incoming: number; open: number };
  ambulances?: { available: number; busy: number; off: number };
  camps?: { upcoming: number };
  programmes?: { active: number };
  beneficiaries?: { active: number };
}

export function toBandSummary(d: ApiDashboard): NgoBandSummary {
  return {
    inStock: d.band_summary.in_stock,
    deployed: d.band_summary.deployed,
    needsAttention: d.band_summary.needs_attention,
    pendingApplications: d.band_summary.pending_applications,
  };
}

export function toDashboard(d: ApiDashboard): NgoDashboardSummary {
  return {
    loansOpen: d.loans.open,
    loansDueThisWeek: d.loans.due_back_this_week,
    tasksOpen: d.tasks.open,
    tasksOverdue: d.tasks.overdue,
    membersActive: d.members.active,
    invitesPending: d.members.invites_pending,
    applicationsAwaitingBand: d.applications.awaiting_band,
  };
}

/** The rest of the same answer, for the dashboard's charts and lists. */
export function toCounts(d: ApiDashboard): NgoCounts {
  // The total is not a status: every other key is.
  const byStatus = Object.fromEntries(
    Object.entries(d.bands ?? {}).filter(([key]) => key !== "total")
  ) as NgoCounts["bands"];
  const approved = d.applications.approved ?? 0;
  return {
    bands: byStatus,
    applications: {
      pending: d.applications.pending,
      awaitingBand: d.applications.awaiting_band,
      // "Approved" counts both the ones still waiting and the ones served.
      bandGiven: Math.max(0, approved - d.applications.awaiting_band),
      rejected: d.applications.rejected ?? 0,
    },
    lentToMothers: d.loans.to_mothers ?? 0,
    lentToHospitals: d.loans.to_hospitals ?? 0,
    loansDueThisWeek: d.loans.due_back_this_week,
    tasksOverdue: d.tasks.overdue,
    tasksUnassigned: d.tasks.unassigned ?? 0,
    emergenciesIncoming: d.emergencies?.incoming ?? 0,
    emergenciesOpen: d.emergencies?.open ?? 0,
    ambulances: d.ambulances ?? null,
    campsUpcoming: d.camps?.upcoming ?? null,
    programsActive: d.programmes?.active ?? null,
    beneficiariesActive: d.beneficiaries?.active ?? null,
  };
}
