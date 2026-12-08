"use client";

import { NotificationsInbox } from "@/features/notifications/components/NotificationsInbox";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function NotificationsPage() {
  usePageTitle("Notifications");
  return <NotificationsInbox />;
}
