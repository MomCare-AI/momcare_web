/**
 * Plans, subscriptions, usage and invoices (`/api/platform-admin/{plans,invoices,usage,hospitals/{id}/subscription}/`),
 * as the console serializers send them. Money and bare counts only: nothing clinical, and
 * nothing here ever limits what a hospital can do.
 */
export type Currency = "PKR" | "USD";

/** The counters a plan prices and limits, in the order the console shows them. */
export const COUNTERS = [
  "active_pregnancies",
  "readings",
  "ai_calls",
  "emails",
  "storage_mb",
  "staff_seats",
] as const;
export type Counter = (typeof COUNTERS)[number];

export interface Plan {
  id: string;
  code: string;
  name: string;
  description: string;
  /** A decimal string such as "26000.00". */
  monthly_price: string;
  currency: Currency;
  /** Soft limits per counter: shown beside usage, never enforced. */
  included: Partial<Record<Counter, number>>;
  /** Price per unit above the included amount, per counter (decimal strings). */
  unit_prices: Partial<Record<Counter, string>>;
  /** Switchable features the plan is sold with: a record, never applied automatically. */
  feature_keys: string[];
  trial_days: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PlanDetail extends Plan {
  /** How many hospitals subscribe to it. */
  subscriptions: number;
}

export interface PlanInput {
  code: string;
  name: string;
  description: string;
  monthly_price: string;
  currency: Currency;
  included: Partial<Record<Counter, number>>;
  unit_prices: Partial<Record<Counter, string>>;
  feature_keys: string[];
  trial_days: number;
  is_active: boolean;
}

export type SubscriptionStatus =
  "trialing" | "active" | "past_due" | "cancelled";

export interface UsageCounters {
  active_pregnancies: number;
  readings: number;
  readings_by_source: Record<string, number>;
  ai_calls: number;
  /** As the provider reported it, in US dollars; null when it reported none. Never estimated or priced. */
  ai_cost_usd: string | null;
  ai_calls_without_cost: number;
  emails: number;
  storage_mb: number;
  staff_seats: number;
}

/** One counter beside the plan's soft limit. */
export interface AgainstPlan {
  metric: Counter;
  label: string;
  unit: string;
  used: number;
  /** Null: the plan sets no limit for it. */
  included: number | null;
  over_limit: boolean;
  /** Counted now, not for the month. */
  snapshot: boolean;
}

export interface MonthUsage {
  /** YYYY-MM, a UTC calendar month. */
  month: string;
  counters: UsageCounters;
  against_plan: AgainstPlan[];
}

export interface PlanFeatures {
  in_plan: string[];
  switched_on_outside_plan: string[];
  in_plan_but_switched_off: string[];
  note: string;
}

interface SubscriptionFields {
  id: string;
  plan: Plan;
  status: SubscriptionStatus;
  status_label: string;
  trial_ends_on: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  billing_email: string;
  /** Console only: never shown to the hospital. */
  notes: string;
  updated_at: string;
  enforcement: string;
  features: PlanFeatures;
}

/** What `GET /hospitals/{id}/subscription/` sends: the hospital, then the subscription's fields spread in, or `subscription: null`. */
export type HospitalBilling = {
  organization_id: string;
  organization_name: string;
  usage?: MonthUsage;
} & (
  ({ subscription?: undefined } & SubscriptionFields) | { subscription: null }
);

export type HospitalSubscription = Extract<HospitalBilling, { plan: Plan }>;

export const hasSubscription = (
  b: HospitalBilling
): b is HospitalSubscription => "plan" in b && b.plan !== undefined;

export interface SubscriptionInput {
  plan: string;
  status: SubscriptionStatus;
  trial_ends_on?: string | null;
  current_period_start?: string | null;
  current_period_end?: string | null;
  billing_email?: string;
  notes?: string;
}

export interface UsageRow {
  organization_id: string;
  organization_name: string;
  status: string;
  plan: string | null;
  subscription_status: SubscriptionStatus | null;
  counters: UsageCounters;
  against_plan: AgainstPlan[];
}

export interface UsagePage {
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
  next: string | null;
  previous: string | null;
  results: UsageRow[];
  month: string;
  /** Counters counted now rather than for the month. */
  snapshot_metrics: Counter[];
}

export type InvoiceStatus = "draft" | "issued" | "paid" | "void";

export interface InvoiceLine {
  /** "plan" or the counter that was priced. */
  code: string;
  label: string;
  quantity: number | string;
  unit_price: string;
  amount: string;
  /** Usage lines only. */
  used?: string;
  included?: string;
}

export interface InvoicePerson {
  id: string;
  email: string;
}

export interface Invoice {
  id: string;
  organization_id: string;
  organization_name: string;
  /** MC-YYYY-NNNNN once issued; null for a draft. */
  number: string | null;
  /** YYYY-MM */
  period: string;
  period_start: string;
  period_end: string;
  status: InvoiceStatus;
  status_label: string;
  /** False: a draft's figures are a live preview. */
  frozen: boolean;
  /** A draft in a list carries `{}` here; open it for the preview. */
  usage: Partial<UsageCounters>;
  lines: InvoiceLine[];
  subtotal: string | null;
  plan_code: string;
  plan_name: string;
  currency: Currency | "";
  due_on: string | null;
  issued_at: string | null;
  paid_at: string | null;
  paid_reference: string;
  voided_at: string | null;
  void_reason: string;
  created_at: string;
  has_file: boolean;
  issued_by?: InvoicePerson | null;
  marked_paid_by?: InvoicePerson | null;
  voided_by?: InvoicePerson | null;
}

export interface InvoiceFilters {
  organization?: string;
  status: "" | InvoiceStatus;
  /** YYYY-MM or blank. */
  month: string;
  page: number;
}

export interface InvoiceFileLink {
  url: string;
  expires_in: number;
  mime_type: string;
  filename: string;
  file_expires_at: string | null;
}
