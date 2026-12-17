"use client";

import { useAlerts } from "@/features/alerts/hooks/useAlerts";

/**
 * Starts the Overview page's own data as soon as the shell mounts, instead
 * of waiting for org/user to resolve and page.tsx to mount before either
 * request even begins — the two waterfalls were fully sequential otherwise.
 * React Query dedupes by query key, so Overview's own hooks just subscribe
 * to whatever this already kicked off rather than firing a second request.
 * Mounted only for the Overview route so other dashboard pages don't pay
 * for data they never use.
 *
 * It no longer fetches the hospital's audit log: no screen reads it any
 * more, and it is hospital_admin only, so every other role's Overview got a
 * refused request on each visit (local e2e, 17 Dec).
 */
export function OverviewPrefetch() {
  useAlerts("live", false);
  return null;
}
