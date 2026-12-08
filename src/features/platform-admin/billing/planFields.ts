import {
  COUNTERS,
  type Counter,
  type Currency,
  type Plan,
  type PlanInput,
} from "./types";

export interface PlanFormValues {
  code: string;
  name: string;
  description: string;
  currency: Currency;
  monthly_price: string;
  trial_days: string;
  is_active: boolean;
  /** Blank = no limit for that counter. */
  included: Record<Counter, string>;
  /** Blank = the counter is not priced. */
  unit_prices: Record<Counter, string>;
  feature_keys: string[];
}

const blank = (): Record<Counter, string> =>
  Object.fromEntries(COUNTERS.map((c) => [c, ""])) as Record<Counter, string>;

export const emptyPlanForm = (): PlanFormValues => ({
  code: "",
  name: "",
  description: "",
  currency: "PKR",
  monthly_price: "",
  trial_days: "30",
  is_active: true,
  included: blank(),
  unit_prices: blank(),
  feature_keys: [],
});

export function toPlanForm(plan: Plan): PlanFormValues {
  const included = blank();
  const unit_prices = blank();
  for (const c of COUNTERS) {
    if (plan.included[c] !== undefined) included[c] = String(plan.included[c]);
    if (plan.unit_prices[c] !== undefined)
      unit_prices[c] = String(plan.unit_prices[c]);
  }
  return {
    code: plan.code,
    name: plan.name,
    description: plan.description,
    currency: plan.currency,
    monthly_price: plan.monthly_price,
    trial_days: String(plan.trial_days),
    is_active: plan.is_active,
    included,
    unit_prices,
    feature_keys: [...plan.feature_keys].sort(),
  };
}

/** What the person must fix before the server is asked; keys are field names, `included.readings`, `unit_prices.readings`. */
export function checkPlanForm(
  v: PlanFormValues,
  creating: boolean
): Record<string, string> {
  const out: Record<string, string> = {};
  if (creating) {
    if (!v.code.trim()) out.code = "Give the plan a short code.";
    else if (!/^[-a-zA-Z0-9_]+$/.test(v.code.trim()))
      out.code = "Letters, digits, dash and underscore only.";
  }
  if (!v.name.trim()) out.name = "Give the plan a name.";
  if (!v.monthly_price.trim())
    out.monthly_price = "Enter the monthly price (0 for a free plan).";
  else if (!/^\d+(\.\d{1,2})?$/.test(v.monthly_price.trim()))
    out.monthly_price = "A number with at most two decimals.";
  const trial = v.trial_days.trim();
  if (!/^\d+$/.test(trial) || Number(trial) > 365)
    out.trial_days = "A whole number from 0 to 365.";
  for (const c of COUNTERS) {
    const inc = v.included[c].trim();
    if (inc && !/^\d+$/.test(inc)) out[`included.${c}`] = "A whole number.";
    const price = v.unit_prices[c].trim();
    if (price && !/^\d+(\.\d{1,4})?$/.test(price))
      out[`unit_prices.${c}`] = "A number with at most four decimals.";
  }
  return out;
}

/** The form as the server's input; blank limits and prices are left out. Call only after `checkPlanForm` found nothing. */
export function fromPlanForm(v: PlanFormValues): PlanInput {
  const included: PlanInput["included"] = {};
  const unit_prices: PlanInput["unit_prices"] = {};
  for (const c of COUNTERS) {
    if (v.included[c].trim()) included[c] = Number(v.included[c].trim());
    if (v.unit_prices[c].trim()) unit_prices[c] = v.unit_prices[c].trim();
  }
  return {
    code: v.code.trim(),
    name: v.name.trim(),
    description: v.description.trim(),
    monthly_price: v.monthly_price.trim(),
    currency: v.currency,
    included,
    unit_prices,
    feature_keys: [...v.feature_keys].sort(),
    trial_days: Number(v.trial_days.trim()),
    is_active: v.is_active,
  };
}

const sameMap = (a: Record<string, unknown>, b: Record<string, unknown>) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    if (a[k] === undefined || b[k] === undefined) return false;
    if (Number(a[k]) !== Number(b[k])) return false;
  }
  return true;
};

/** Only what differs from the saved plan. The code never changes: a subscription finds its plan by it. */
export function planChanges(plan: Plan, next: PlanInput): Partial<PlanInput> {
  const out: Partial<PlanInput> = {};
  if (next.name !== plan.name) out.name = next.name;
  if (next.description !== plan.description) out.description = next.description;
  if (next.currency !== plan.currency) out.currency = next.currency;
  if (Number(next.monthly_price) !== Number(plan.monthly_price))
    out.monthly_price = next.monthly_price;
  if (next.trial_days !== plan.trial_days) out.trial_days = next.trial_days;
  if (next.is_active !== plan.is_active) out.is_active = next.is_active;
  if (!sameMap(next.included, plan.included)) out.included = next.included;
  if (!sameMap(next.unit_prices, plan.unit_prices))
    out.unit_prices = next.unit_prices;
  if (
    JSON.stringify([...next.feature_keys].sort()) !==
    JSON.stringify([...plan.feature_keys].sort())
  )
    out.feature_keys = next.feature_keys;
  return out;
}
