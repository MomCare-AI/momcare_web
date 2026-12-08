/**
 * AI usage (`/api/platform-admin/ai-usage/`): calls, tokens, the provider's reported cost and
 * latency from the usage log. Never a prompt or an answer: none is ever stored.
 */
export type AiGroupBy = "day" | "organization" | "feature" | "model";

export interface AiFigures {
  calls: number;
  failures: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  /** Summed where the provider reported one, in US dollars. Null: none was reported. Never estimated. */
  cost_usd: string | null;
  calls_with_cost: number;
  calls_without_cost: number;
  latency_ms_p50: number | null;
  latency_ms_p90: number | null;
}

export interface AiGroup extends AiFigures {
  /** A day (YYYY-MM-DD), a hospital id (null: platform-side calls), a feature code or a model id. */
  key: string | null;
  label: string;
}

export interface AiUsage {
  period: { from: string; to: string; day_boundary: string };
  filters: {
    organization: string | null;
    feature: string | null;
    model: string | null;
  };
  group_by: AiGroupBy;
  totals: AiFigures;
  groups: AiGroup[];
  cost_currency: "USD";
  notes: string[];
}

export interface AiUsageFilters {
  from: string;
  to: string;
  /** A hospital id, "platform" for calls with no hospital, or blank. */
  organization: string;
  feature: string;
  model: string;
  group_by: AiGroupBy;
}
