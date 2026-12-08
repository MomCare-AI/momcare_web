import type {
  ApplicationStatus,
  BandEvent,
  BandStatus,
  NgoBand,
  NgoBandApplication,
  NgoBandSummary,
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
  applications: { pending: number; awaiting_band: number };
  loans: { open: number; due_back_this_week: number };
  tasks: { open: number; overdue: number };
  members: { active: number; invites_pending: number };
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
