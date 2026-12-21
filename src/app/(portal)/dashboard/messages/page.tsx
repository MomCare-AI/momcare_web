"use client";

import { useSearchParams } from "next/navigation";

import { MessagesInbox } from "@/features/care-messages/components/MessagesInbox";
import { isInboxStatus } from "@/features/care-messages/words";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { usePageTitle } from "@/hooks/usePageTitle";

import { usePortal } from "../portal";

export default function MessagesPage() {
  usePageTitle("Messages");
  const { org, isHospitalAdmin } = usePortal();
  const locations = useLocations();
  // The dashboard's Overdue tile opens this page on its filter.
  const wanted = useSearchParams().get("status");
  const initialStatus = isInboxStatus(wanted) ? wanted : "open";
  // The branch filter is the admin's: everyone else already sees only their own branches.
  const branches = isHospitalAdmin
    ? (locations.data?.results ?? [])
        .filter((l) => l.is_active)
        .map((l) => ({ id: l.id, name: l.name }))
    : undefined;
  return (
    <MessagesInbox
      key={initialStatus}
      zone={org.timezone || null}
      branches={branches}
      initialStatus={initialStatus}
    />
  );
}
