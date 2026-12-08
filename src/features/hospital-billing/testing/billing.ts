import type { Invoice, MonthUsage, MySubscription, Plan } from "../types";
import type { FeatureRow, MyFeatures } from "../types";

/** The hospital's clock in the tests. */
export const ZONE = "Asia/Karachi";

export const PLAN: Plan = {
  id: "pl1",
  code: "standard",
  name: "Standard",
  description: "For one hospital with up to 200 pregnancies.",
  monthly_price: "26000.00",
  currency: "PKR",
  included: {
    active_pregnancies: 200,
    readings: 50000,
    ai_calls: 500,
    emails: 1000,
    storage_mb: 500,
    staff_seats: 30,
  },
  unit_prices: { active_pregnancies: "100.00" },
  feature_keys: ["nutrition"],
  trial_days: 30,
  is_active: true,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

export const USAGE: MonthUsage = {
  month: "2026-12",
  counters: {
    active_pregnancies: 210,
    readings: 1200,
    readings_by_source: { manual: 200, device: 1000, lab_report: 0 },
    ai_calls: 40,
    ai_cost_usd: "0.1234",
    ai_calls_without_cost: 2,
    emails: 90,
    storage_mb: 12.5,
    staff_seats: 9,
  },
  against_plan: [
    {
      metric: "active_pregnancies",
      label: "Active pregnancies",
      unit: "pregnancies",
      used: 210,
      included: 200,
      over_limit: true,
      snapshot: false,
    },
    {
      metric: "readings",
      label: "Readings received",
      unit: "readings",
      used: 1200,
      included: 50000,
      over_limit: false,
      snapshot: false,
    },
    {
      metric: "ai_calls",
      label: "AI calls",
      unit: "calls",
      used: 40,
      included: 500,
      over_limit: false,
      snapshot: false,
    },
    {
      metric: "emails",
      label: "Emails sent",
      unit: "emails",
      used: 90,
      included: null,
      over_limit: false,
      snapshot: false,
    },
    {
      metric: "storage_mb",
      label: "Stored files",
      unit: "MB",
      used: 12.5,
      included: 500,
      over_limit: false,
      snapshot: true,
    },
    {
      metric: "staff_seats",
      label: "Active staff accounts",
      unit: "accounts",
      used: 9,
      included: 30,
      over_limit: false,
      snapshot: true,
    },
  ],
};

export const SUBSCRIPTION: MySubscription = {
  id: "s1",
  organization_id: "o1",
  plan: PLAN,
  status: "active",
  status_label: "Active",
  trial_ends_on: null,
  current_period_start: "2026-12-01",
  current_period_end: "2026-12-31",
  billing_email: "accounts@cityhospital.pk",
  updated_at: "2026-12-01T00:00:00Z",
  usage: USAGE,
};

export const TRIALING: MySubscription = {
  ...SUBSCRIPTION,
  status: "trialing",
  status_label: "Trial",
  trial_ends_on: "2027-01-10",
};
export const PAST_DUE: MySubscription = {
  ...SUBSCRIPTION,
  status: "past_due",
  status_label: "Past due",
};
export const NO_PLAN = { subscription: null, usage: USAGE };

const lines = [
  {
    code: "plan",
    label: "Standard plan (monthly)",
    quantity: 1,
    unit_price: "26000.00",
    amount: "26000.00",
  },
  {
    code: "active_pregnancies",
    label: "Active pregnancies above the included 200 pregnancies",
    used: "210",
    included: "200",
    quantity: "10",
    unit_price: "100.00",
    amount: "1000.00",
  },
];

const base: Invoice = {
  id: "i1",
  organization_id: "o1",
  organization_name: "City Hospital",
  number: "MC-2026-00011",
  period: "2026-11",
  period_start: "2026-11-01",
  period_end: "2026-11-30",
  status: "issued",
  status_label: "Issued",
  frozen: true,
  usage: USAGE.counters,
  lines,
  subtotal: "27000.00",
  plan_code: "standard",
  plan_name: "Standard",
  currency: "PKR",
  due_on: "2026-12-14",
  // 20:30 UTC on the 30th is 01:30 on 1 December in Karachi.
  issued_at: "2026-11-30T20:30:00Z",
  paid_at: null,
  paid_reference: "",
  voided_at: null,
  void_reason: "",
  created_at: "2026-11-30T20:00:00Z",
  has_file: true,
};

export const ISSUED: Invoice = base;
export const PAID: Invoice = {
  ...base,
  id: "i2",
  number: "MC-2026-00010",
  period: "2026-10",
  period_start: "2026-10-01",
  period_end: "2026-10-31",
  status: "paid",
  status_label: "Paid",
  paid_at: "2026-11-05T09:00:00Z",
  paid_reference: "TT-4471",
};
export const VOID: Invoice = {
  ...base,
  id: "i3",
  number: "MC-2026-00009",
  period: "2026-09",
  period_start: "2026-09-01",
  period_end: "2026-09-30",
  status: "void",
  status_label: "Void",
  voided_at: "2026-10-02T09:00:00Z",
  void_reason: "Issued to the wrong plan.",
};

export const row = (
  key: string,
  label: string,
  over: Partial<FeatureRow> = {}
): FeatureRow => ({
  key,
  label,
  description: `${label} description.`,
  locked: false,
  depends_on: [],
  enabled: true,
  effective: true,
  reason: "",
  changed_at: null,
  ...over,
});

export const FEATURES: MyFeatures = {
  organization_id: "o1",
  enabled: {},
  features: [
    row("sign_in", "Sign-in and accounts", { locked: true }),
    row("nutrition", "Daily food log", {
      enabled: false,
      effective: false,
      reason: "Not part of the pilot.",
      changed_at: "2026-12-01T20:30:00Z",
    }),
    row("meal_photo_ai", "Meal photo recognition", {
      depends_on: ["nutrition"],
      effective: false,
    }),
    row("appointments", "Appointments"),
  ],
  switched_by: "platform",
  detail:
    "Feature switches are set by the MomCare platform team. Contact support to change one.",
};
