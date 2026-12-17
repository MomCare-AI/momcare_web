import { redirect } from "next/navigation";

import { alertTarget } from "./target";

/**
 * The link in every alert email: `FRONTEND_URL/alerts/<id>`
 * (backend `alerts/notifications.py`). No page lived here, so the email's
 * "sign in to acknowledge the alert" link was a 404 (local e2e, 17 Dec).
 * It forwards to the alerts page with that alert opened. Only an id shaped
 * like one is passed on; anything else opens the list.
 */
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(alertTarget(id));
}
