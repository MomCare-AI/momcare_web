/**
 * What the hospital reads about its own plan, usage, invoices and feature switches
 * (`/api/organization/me/{subscription,invoices,features}/`). The shapes of the figures are the console's
 * (`platform-admin/billing/types.ts`); the console-only fields (notes, who issued) never reach a hospital.
 * Read-only: only the MomCare team changes any of it, and nothing here limits what a hospital can do.
 */
import type {
  Invoice,
  InvoiceFileLink,
  InvoiceStatus,
  MonthUsage,
  Plan,
  SubscriptionStatus,
} from "@/features/platform-admin/billing/types";

export type {
  Invoice,
  InvoiceFileLink,
  InvoiceStatus,
  MonthUsage,
  Plan,
  SubscriptionStatus,
};

export interface MySubscription {
  id: string;
  organization_id: string;
  plan: Plan;
  status: SubscriptionStatus;
  status_label: string;
  /** Calendar dates, not instants. */
  trial_ends_on: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  billing_email: string;
  updated_at: string;
  usage?: MonthUsage;
}

/** A hospital the MomCare team has not given a plan yet still sees its usage. */
export interface NoSubscription {
  subscription: null;
  usage?: MonthUsage;
}

export type MyBilling = MySubscription | NoSubscription;

export const hasPlan = (b: MyBilling): b is MySubscription =>
  "plan" in b && b.plan !== undefined;

export interface InvoiceFilters {
  status: "" | Exclude<InvoiceStatus, "draft">;
  page: number;
}

export interface FeatureRow {
  key: string;
  label: string;
  description: string;
  /** Safety features and the record itself: never switchable. */
  locked: boolean;
  depends_on: string[];
  /** The stored switch. */
  enabled: boolean;
  /** What actually applies: the switch and every feature it depends on. */
  effective: boolean;
  /** Why the MomCare team switched it off. */
  reason: string;
  changed_at: string | null;
}

export interface MyFeatures {
  organization_id: string;
  enabled: Record<string, boolean>;
  features: FeatureRow[];
  switched_by: string;
  detail: string;
}
