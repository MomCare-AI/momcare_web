/** Shapes the NGO community endpoints send (checked against the backend's payload builders). */

export interface AreaRef {
  id: number;
  name: string;
}

export interface MemberArea {
  country_code: string;
  admin1: AreaRef | null;
  admin2: AreaRef | null;
  village: string;
}

export type MemberStatus = "active" | "withdrawn" | "closed";

export interface CommunityMember {
  id: string;
  name: string;
  phone: string;
  area: MemberArea;
  age_years: number | null;
  date_of_birth: string | null;
  /** `YYYY-MM`. */
  expected_delivery_month: string | null;
  home_location: {
    latitude: string | number;
    longitude: string | number;
  } | null;
  assigned_worker: { id: string; name: string } | null;
  app_linked: boolean;
  status: MemberStatus;
  deidentified: boolean;
  last_visit_at: string | null;
  created_at: string;
  updated_at: string;
}

export type ConsentPurpose = "community_outreach" | "home_location";
export type ConsentStatus = "granted" | "withdrawn" | "not_asked";

export interface ConsentState {
  status: ConsentStatus;
  text_version: string | null;
  method: string | null;
  changed_at: string | null;
}

export interface Screening {
  id: string;
  context: string;
  home_visit_id: string | null;
  camp_id: string | null;
  measured_at: string;
  values: Record<string, number | null>;
  glucose_context: string | null;
  level: string | null;
  reasons: unknown;
  suggested_referral: { urgency: string; text: string } | null;
  evaluated_with: string;
  created_at: string;
}

export interface DangerSign {
  code: string;
  label: string;
  severity: string;
}

export interface HomeVisit {
  id: string;
  member_id: string;
  worker: { id: string; name: string };
  visited_at: string;
  checkin: {
    method: string;
    latitude: string | number | null;
    longitude: string | number | null;
    accuracy_m: number | null;
    captured_at: string | null;
    distance_from_home_m: number | null;
    far_from_home: boolean;
  };
  checklist: { id: string; name: string; version: number } | null;
  answers: Record<string, unknown>;
  phase: string;
  danger_signs: DangerSign[];
  danger_severity: string;
  advice: { en: string; ur: string };
  outcome: string;
  notes: string;
  screenings: Screening[];
  referral_ids: string[];
  corrects: string | null;
  deidentified: boolean;
  created_at: string;
}

export type ReferralStatus =
  | "sent"
  | "received"
  | "contacted"
  | "enrolled"
  | "not_enrolled"
  | "did_not_attend"
  | "closed"
  | "cancelled";

export type Urgency = "emergency" | "urgent" | "routine";

export interface ReferralEvent {
  type: string;
  label: string;
  side: string;
  reason: string | null;
  reason_label: string | null;
  by: string | null;
  at: string;
}

export interface Referral {
  id: string;
  member: { id: string; name: string | null; deidentified: boolean };
  hospital: { id: string; name: string };
  location: { id: string; name: string } | null;
  urgency: Urgency;
  reasons: unknown;
  status: ReferralStatus;
  status_label: string;
  outcome: string;
  outcome_reason: string | null;
  outcome_reason_label: string | null;
  sent_by: string;
  sent_at: string;
  received_at: string | null;
  outcome_at: string | null;
  cancelled_at: string | null;
  home_visit_id: string | null;
  summary?: Record<string, unknown>;
  note?: string;
  consent?: {
    acknowledged_at: string | null;
    text_version: string;
    method: string;
  };
  events?: ReferralEvent[];
}

export interface MemberDetail extends CommunityMember {
  consents: Record<ConsentPurpose, ConsentState>;
  visits: HomeVisit[];
  referrals: Referral[];
}

export interface ReferralHospital {
  id: string;
  name: string;
  city: string;
  locations: { id: string; name: string }[];
}

export type ChecklistPhase = "antenatal" | "postnatal" | "any";
export type ChecklistStatus = "draft" | "published" | "retired";
export type ItemType = "yes_no" | "choice" | "number" | "text";

export interface ChecklistItem {
  code: string;
  label: string;
  label_ur?: string;
  type: ItemType;
  required: boolean;
  source?: string;
  choices?: string[];
  min?: number | null;
  max?: number | null;
  unit?: string;
}

export interface Checklist {
  id: string;
  name: string;
  description: string;
  phase: ChecklistPhase;
  version: number;
  status: ChecklistStatus;
  items: ChecklistItem[];
  published_at: string | null;
  retired_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChecklistInput {
  name: string;
  description: string;
  phase: ChecklistPhase;
  items: ChecklistItem[];
}

export type SurveyStatus = "draft" | "open" | "closed";
export type QuestionType = "rating" | "yes_no" | "choice" | "text";
export type SurveyAudience = "all_members" | "programme";

export interface SurveyQuestion {
  code: string;
  text: string;
  type: QuestionType;
  required: boolean;
  choices?: string[];
}

export interface Survey {
  id: string;
  title: string;
  description: string;
  questions: SurveyQuestion[];
  status: SurveyStatus;
  audience: SurveyAudience;
  programme: { id: string; name: string } | null;
  opened_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
  /** A count, or "<5" when 1 to 4 people answered. */
  responses?: number | string;
}

export interface SurveyInput {
  title: string;
  description: string;
  audience: SurveyAudience;
  programme: string | null;
  questions: SurveyQuestion[];
}

export interface SurveyQuestionResult {
  code: string;
  text: string;
  type: QuestionType;
  answered: number | string;
  counts?: Record<string, number | string>;
  mean?: number | null;
  /** Free text: NGO admins only; `null` when the server withholds it. */
  texts?: string[] | null;
}

export interface SurveyResults {
  survey: Survey;
  responses: number | string;
  questions: SurveyQuestionResult[];
  suppression: string;
  free_text: string;
  anonymous: boolean;
}

export interface MemberFilters {
  search: string;
  status: string;
  worker: string;
}

export interface MemberEdit {
  name?: string;
  phone?: string;
  village?: string;
  age_years?: number | null;
  date_of_birth?: string | null;
  expected_delivery_month?: string | null;
  country_code?: string;
  admin1?: number | null;
  admin2?: number | null;
}

export interface VisitFilters {
  from: string;
  to: string;
  worker: string;
  dangerSigns: boolean;
  farFromHome: boolean;
}

/** What a camp screening suggests; a person still presses send. */
export interface ReferralPrefill {
  member: string;
  screening: string;
  urgency: Urgency;
  note: string;
}

export interface ReferralInput {
  member: string;
  /** The camp or home screening the referral rests on, when there is one. */
  screening?: string;
  to_organization: string;
  to_location: string | null;
  urgency: Urgency;
  note: string;
  consent: {
    acknowledged: true;
    method: "verbal" | "signed" | "thumbprint";
    text_version: string;
  };
}
