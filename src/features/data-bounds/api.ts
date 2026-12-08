import { authFetch } from "@/core/api/authFetch";

import type {
  BoundChange,
  BoundInput,
  BoundScope,
  EffectiveBound,
  EffectiveBounds,
} from "./types";

const num = (v: unknown): number | null =>
  v === null || v === undefined || v === "" ? null : Number(v);

function normaliseBound(raw: Record<string, unknown>): EffectiveBound {
  return {
    ...(raw as unknown as EffectiveBound),
    normal_min: num(raw.normal_min),
    normal_max: num(raw.normal_max),
    severe_low: num(raw.severe_low),
    severe_high: num(raw.severe_high),
    platform_normal_min: num(raw.platform_normal_min),
    platform_normal_max: num(raw.platform_normal_max),
  };
}

function normaliseBounds(body: { results?: Record<string, unknown>[] }) {
  return { results: (body.results ?? []).map(normaliseBound) };
}

/** An API error as one readable line; `{bounds: {metric: [msg]}}` is keyed by metric. */
export class BoundsError extends Error {
  constructor(
    message: string,
    /** Messages by metric, for the rows that were refused. */
    readonly byMetric: Record<string, string> = {}
  ) {
    super(message);
  }
}

function toError(body: unknown, status: number): BoundsError {
  const fallback = `Request failed (${status}). Please try again.`;
  if (!body || typeof body !== "object") return new BoundsError(fallback);
  const rec = body as Record<string, unknown>;
  const first = (v: unknown): string | null => {
    if (typeof v === "string") return v;
    if (Array.isArray(v)) return first(v[0]);
    return null;
  };
  if (typeof rec.detail === "string") return new BoundsError(rec.detail);
  const byMetric: Record<string, string> = {};
  if (
    rec.bounds &&
    typeof rec.bounds === "object" &&
    !Array.isArray(rec.bounds)
  ) {
    for (const [metric, msgs] of Object.entries(rec.bounds)) {
      const msg = first(msgs);
      if (msg) byMetric[metric] = msg;
    }
  }
  const reason = first(rec.reason);
  const general =
    reason ??
    first(rec.bounds) ??
    Object.values(byMetric)[0] ??
    first(Object.values(rec)[0]) ??
    fallback;
  return new BoundsError(general, byMetric);
}

function query(scope: BoundScope): string {
  if (scope.level === "patient") return `?patient=${scope.id}`;
  if (scope.level === "location") return `?location=${scope.id}`;
  return "";
}

function writePath(scope: BoundScope): string {
  if (scope.level === "patient")
    return `/api/data-bounds/patients/${scope.id}/`;
  if (scope.level === "location")
    return `/api/data-bounds/locations/${scope.id}/`;
  return "/api/data-bounds/organization/";
}

export async function getBounds(scope: BoundScope): Promise<EffectiveBounds> {
  const res = await authFetch(`/api/data-bounds/${query(scope)}`);
  const body = await res.json().catch(() => null);
  if (!res.ok) throw toError(body, res.status);
  return normaliseBounds(body);
}

export async function saveBounds(
  scope: BoundScope,
  bounds: BoundInput[],
  reason: string
): Promise<EffectiveBounds> {
  const res = await authFetch(writePath(scope), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bounds, reason }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw toError(body, res.status);
  return normaliseBounds(body);
}

export async function getBoundHistory(
  scope: BoundScope,
  pageSize = 10
): Promise<BoundChange[]> {
  const params = new URLSearchParams({
    page: "1",
    page_size: String(pageSize),
  });
  if (scope.level === "patient") params.set("patient", scope.id);
  else if (scope.level === "location") params.set("location", scope.id);
  else params.set("level", "organization");
  const res = await authFetch(`/api/data-bounds/history/?${params}`);
  const body = await res.json().catch(() => null);
  if (!res.ok) throw toError(body, res.status);
  return ((body.results ?? []) as Record<string, unknown>[]).map((r) => ({
    ...(r as unknown as BoundChange),
    old_min: num(r.old_min),
    old_max: num(r.old_max),
    new_min: num(r.new_min),
    new_max: num(r.new_max),
  }));
}
