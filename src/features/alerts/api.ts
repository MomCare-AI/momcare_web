import { authFetch, authJson } from "@/core/api/authFetch";

import type { Alert, AlertDetail, AlertPage } from "./types";

/** Defaults to live alerts; pass "resolved" for the record of what happened.
 *  `assignedToMe` mirrors the patient list's own param — see
 *  core/alerts/api/views.py:_scope_to_assigned — and is silently ignored
 *  (empty result) for hospital_admin, for whom "my alerts" isn't a concept. */
export function listAlerts(
  status: "live" | "resolved" = "live",
  assignedToMe = false,
  page = 1,
  pageSize?: number
) {
  const query = new URLSearchParams({ status });
  if (assignedToMe) query.set("assigned_to", "me");
  if (page > 1) query.set("page", String(page));
  if (pageSize) query.set("page_size", String(pageSize));
  return authJson<AlertPage>(`/api/alerts/?${query}`);
}

/** Pages of 100 read for the trend before it says it is not complete. */
const TREND_PAGES = 4;

/**
 * Every alert raised since `start`, still open or already closed. An alert
 * raised after `start` was also closed after it, and closed ones arrive newest
 * first, so reading stops at the first page that ends before `start`.
 */
export async function listAlertsSince(start: number, assignedToMe: boolean) {
  const read = async (status: "live" | "resolved") => {
    const rows: Alert[] = [];
    for (let page = 1; page <= TREND_PAGES; page += 1) {
      const body = await listAlerts(status, assignedToMe, page, 100);
      rows.push(...body.results);
      const last = body.results.at(-1);
      const past =
        status === "resolved" &&
        Boolean(last?.resolved_at) &&
        new Date(last!.resolved_at!).getTime() < start;
      if (past || rows.length >= body.count || body.results.length === 0)
        return { rows, complete: true };
    }
    return { rows, complete: false };
  };
  const [live, resolved] = await Promise.all([read("live"), read("resolved")]);
  return {
    alerts: [...live.rows, ...resolved.rows].filter(
      (alert) => new Date(alert.raised_at).getTime() >= start
    ),
    complete: live.complete && resolved.complete,
  };
}

export function getAlert(alertId: string) {
  return authJson<AlertDetail>(`/api/alerts/${alertId}/`);
}

export async function acknowledgeAlert(alertId: string) {
  const res = await authFetch(`/api/alerts/${alertId}/acknowledge/`, {
    method: "POST",
  });
  const body = await res.json().catch(() => null);
  if (!res.ok)
    throw new Error(body?.detail ?? "Could not acknowledge this alert.");
  return body as AlertDetail;
}

export async function resolveAlert(alertId: string, resolution: string) {
  const res = await authFetch(`/api/alerts/${alertId}/resolve/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resolution }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.detail ?? "Could not close this alert.");
  return body as AlertDetail;
}
