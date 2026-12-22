/**
 * Replies written to match the billing console
 * (backend `core/billing/api/serializers.py`, `console_views.py`, `usage.py`). They
 * prove the portal's own handling only, never that the live API behaves this way.
 */
import type {
  AgainstPlan,
  HospitalBilling,
  Invoice,
  Plan,
  UsageCounters,
  UsagePage,
} from "@/features/platform-admin/billing/types";
import type { FeatureDef } from "@/features/platform-admin/switches/types";

export const PLAN: Plan = {
  id: "p1",
  code: "district-standard",
  name: "District Standard",
  description: "For one district hospital.",
  monthly_price: "26000.00",
  currency: "PKR",
  included: { active_pregnancies: 500, readings: 20000, staff_seats: 40 },
  unit_prices: { readings: "0.40", ai_calls: "2.0000" },
  feature_keys: ["appointments", "nutrition"],
  trial_days: 30,
  is_active: true,
  created_at: "2026-11-01T09:00:00Z",
  updated_at: "2026-11-02T09:00:00Z",
};

export const PLAN_RETIRED: Plan = {
  ...PLAN,
  id: "p0",
  code: "legacy",
  name: "Legacy",
  description: "",
  monthly_price: "10000.00",
  included: {},
  unit_prices: {},
  feature_keys: [],
  trial_days: 0,
  is_active: false,
};

export const FEATURE_DEFS: FeatureDef[] = [
  {
    key: "appointments",
    label: "Appointments",
    description: "Bookings.",
    locked: false,
    depends_on: [],
    app_key: null,
    hospitals_switched_off: 0,
  },
  {
    key: "nutrition",
    label: "Nutrition log",
    description: "Food log.",
    locked: false,
    depends_on: [],
    app_key: null,
    hospitals_switched_off: 1,
  },
  {
    key: "alerts",
    label: "Alerts",
    description: "Always on.",
    locked: true,
    depends_on: [],
    app_key: null,
    hospitals_switched_off: 0,
  },
];

export const COUNTERS_USED: UsageCounters = {
  active_pregnancies: 612,
  readings: 18000,
  readings_by_source: { manual: 3000, device: 14500, lab_report: 500 },
  ai_calls: 900,
  ai_cost_usd: "1.2300",
  ai_calls_without_cost: 12,
  emails: 340,
  storage_mb: 84.5,
  staff_seats: 31,
};

export const AGAINST_PLAN: AgainstPlan[] = [
  {
    metric: "active_pregnancies",
    label: "Active pregnancies",
    unit: "pregnancies",
    used: 612,
    included: 500,
    over_limit: true,
    snapshot: false,
  },
  {
    metric: "readings",
    label: "Readings received",
    unit: "readings",
    used: 18000,
    included: 20000,
    over_limit: false,
    snapshot: false,
  },
  {
    metric: "ai_calls",
    label: "AI calls",
    unit: "calls",
    used: 900,
    included: null,
    over_limit: false,
    snapshot: false,
  },
  {
    metric: "emails",
    label: "Emails sent",
    unit: "emails",
    used: 340,
    included: null,
    over_limit: false,
    snapshot: false,
  },
  {
    metric: "storage_mb",
    label: "Stored files",
    unit: "MB",
    used: 84.5,
    included: null,
    over_limit: false,
    snapshot: true,
  },
  {
    metric: "staff_seats",
    label: "Active staff accounts",
    unit: "accounts",
    used: 31,
    included: 40,
    over_limit: false,
    snapshot: true,
  },
];

export const BILLING_SUBSCRIBED: HospitalBilling = {
  organization_id: "h1",
  organization_name: "Noor Mother & Child Hospital",
  id: "s1",
  plan: PLAN,
  status: "active",
  status_label: "Active",
  trial_ends_on: "2026-11-30",
  current_period_start: "2026-12-01",
  current_period_end: "2026-12-31",
  billing_email: "accounts@noor.example",
  notes: "Converted after the December review.",
  updated_at: "2026-12-02T09:00:00Z",
  enforcement:
    "none: usage over the plan is shown, never blocked; billing never limits clinical care",
  features: {
    in_plan: ["appointments", "nutrition"],
    switched_on_outside_plan: ["unknown_extra"],
    in_plan_but_switched_off: ["nutrition"],
    note: "The plan's features are a record.",
  },
  usage: {
    month: "2026-12",
    counters: COUNTERS_USED,
    against_plan: AGAINST_PLAN,
  },
};

export const BILLING_NONE: HospitalBilling = {
  organization_id: "h2",
  organization_name: "Rahma Clinic",
  subscription: null,
  usage: {
    month: "2026-12",
    counters: COUNTERS_USED,
    against_plan: AGAINST_PLAN.map((a) => ({
      ...a,
      included: null,
      over_limit: false,
    })),
  },
};

const base = {
  organization_id: "h1",
  organization_name: "Noor Mother & Child Hospital",
  period: "2026-11",
  period_start: "2026-11-01",
  period_end: "2026-11-30",
  due_on: null,
  issued_at: null,
  paid_at: null,
  paid_reference: "",
  voided_at: null,
  void_reason: "",
  created_at: "2026-12-01T09:00:00Z",
  issued_by: null,
  marked_paid_by: null,
  voided_by: null,
} as const;

/** A draft as a list shows it: stored (empty) figures, no preview. */
export const DRAFT_IN_LIST: Invoice = {
  ...base,
  id: "i1",
  number: null,
  status: "draft",
  status_label: "Draft",
  frozen: false,
  usage: {},
  lines: [],
  subtotal: null,
  plan_code: "",
  plan_name: "",
  currency: "",
  has_file: false,
};

const LINES = [
  {
    code: "plan",
    label: "District Standard plan (monthly)",
    quantity: 1,
    unit_price: "26000.00",
    amount: "26000.00",
  },
  {
    code: "readings",
    label: "Readings received above the included 20000 readings",
    used: "21000",
    included: "20000",
    quantity: "1000",
    unit_price: "0.40",
    amount: "400.00",
  },
];

/** The same draft opened: a live preview. */
export const DRAFT_PREVIEW: Invoice = {
  ...DRAFT_IN_LIST,
  usage: COUNTERS_USED,
  lines: LINES,
  subtotal: "26400.00",
  plan_code: "district-standard",
  plan_name: "District Standard",
  currency: "PKR",
};

export const ISSUED: Invoice = {
  ...base,
  id: "i2",
  number: "MC-2026-00007",
  status: "issued",
  status_label: "Issued",
  frozen: true,
  usage: COUNTERS_USED,
  lines: LINES,
  subtotal: "26400.00",
  plan_code: "district-standard",
  plan_name: "District Standard",
  currency: "PKR",
  due_on: "2026-12-29",
  issued_at: "2026-12-01T10:00:00Z",
  has_file: true,
  issued_by: { id: "pa1", email: "root@momcare.test" },
};

export const PAID: Invoice = {
  ...ISSUED,
  id: "i3",
  number: "MC-2026-00006",
  period: "2026-10",
  period_start: "2026-10-01",
  period_end: "2026-10-31",
  status: "paid",
  status_label: "Paid",
  paid_at: "2026-12-03T12:00:00Z",
  paid_reference: "HBL bank transfer TRX-2026-118842",
  marked_paid_by: { id: "pa1", email: "root@momcare.test" },
};

export const VOIDED: Invoice = {
  ...ISSUED,
  id: "i4",
  number: "MC-2026-00005",
  period: "2026-09",
  period_start: "2026-09-01",
  period_end: "2026-09-30",
  status: "void",
  status_label: "Void",
  voided_at: "2026-12-02T08:00:00Z",
  void_reason: "Drafted for the wrong month.",
  voided_by: { id: "pa1", email: "root@momcare.test" },
};

export const USAGE_PAGE: UsagePage = {
  count: 2,
  page: 1,
  page_size: 20,
  total_pages: 1,
  next: null,
  previous: null,
  month: "2026-12",
  snapshot_metrics: ["storage_mb", "staff_seats"],
  results: [
    {
      organization_id: "h1",
      organization_name: "Noor Mother & Child Hospital",
      status: "approved",
      plan: "district-standard",
      subscription_status: "active",
      counters: COUNTERS_USED,
      against_plan: AGAINST_PLAN,
    },
    {
      organization_id: "h2",
      organization_name: "Rahma Clinic",
      status: "suspended",
      plan: null,
      subscription_status: null,
      counters: {
        ...COUNTERS_USED,
        ai_calls: 50,
        ai_cost_usd: null,
        ai_calls_without_cost: 50,
      },
      against_plan: AGAINST_PLAN.map((a) => ({
        ...a,
        used: a.metric === "ai_calls" ? 50 : a.used,
        included: null,
        over_limit: false,
      })),
    },
  ],
};
