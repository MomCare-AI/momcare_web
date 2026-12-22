export interface NgoSession {
  /** The signed-in member's own id, to tell which tasks are theirs. */
  userId: string;
  email: string;
  organizationName: string;
  displayName: string;
  /** `ngo_admin` or `ngo_coordinator`. */
  roleCode: string;
  /** "Verified by MomCare" once the organisation is verified; otherwise null. */
  badge: string | null;
}

/** The overview's counts, as the NGO API reports them. */
export interface NgoDashboardSummary {
  loansOpen: number;
  loansDueThisWeek: number;
  tasksOpen: number;
  tasksOverdue: number;
  membersActive: number;
  invitesPending: number;
  applicationsAwaitingBand: number;
}

export type BandStatus =
  | "in_stock"
  | "deployed"
  | "offline"
  | "low_battery"
  | "recall_pending"
  | "returned"
  | "retired";

/** The API's event code; unknown codes fall back to its own `typeLabel`. */
export type BandEventType = string;

export interface BandEvent {
  id: string;
  at: string;
  type: BandEventType;
  /** The server's own wording for the event, when it sent one. */
  typeLabel: string | null;
  note: string;
}

/** An NGO-owned band, on loan once deployed (see docs/ngo-portal-design.md). */
export interface NgoBand {
  /** Newest last. Written by the repository, never by the UI. */
  events: BandEvent[];
  id: string;
  serial: string;
  batch: string;
  status: BandStatus;
  batteryPercent: number | null;
  lastSyncAt: string | null;
  /** Beneficiary and hospital are shown by name only — no clinical data. */
  holderName: string | null;
  hospitalName: string | null;
}

export type ApplicationStatus = "pending" | "approved" | "rejected";

export interface NgoBandApplication {
  id: string;
  applicantName: string;
  area: string;
  source: "mother_app" | "hospital";
  requestedAt: string;
  status: ApplicationStatus;
  allocatedBandSerial: string | null;
}

export interface NgoBandSummary {
  inStock: number;
  deployed: number;
  needsAttention: number;
  pendingApplications: number;
}

export type SubsidyLevel = "full" | "partial" | "standard";

export const SUBSIDY_LEVELS: { value: SubsidyLevel; label: string }[] = [
  { value: "standard", label: "Standard" },
  { value: "partial", label: "Partly subsidised" },
  { value: "full", label: "Fully subsidised" },
];

/** Lending a band in stock to a hospital. Tracking only: no money moves through MomCare. */
export interface LendInput {
  organization: string;
  subsidy_level: SubsidyLevel;
  due_back_on: string;
  note: string;
}

/** Everything else the dashboard request answers, for its charts and lists.
 *  `null` where the server did not send that part. */
export interface NgoCounts {
  bands: Partial<Record<BandStatus, number>>;
  applications: {
    pending: number;
    awaitingBand: number;
    bandGiven: number;
    rejected: number;
  };
  lentToMothers: number;
  lentToHospitals: number;
  loansDueThisWeek: number;
  tasksOverdue: number;
  tasksUnassigned: number;
  emergenciesIncoming: number;
  emergenciesOpen: number;
  ambulances: { available: number; busy: number; off: number } | null;
  campsUpcoming: number | null;
  programsActive: number | null;
  beneficiariesActive: number | null;
}
