"use client";

import { CommunityReferralsPanel } from "@/features/community-referrals/components/CommunityReferralsPanel";
import { usePageTitle } from "@/hooks/usePageTitle";

import { usePortal } from "../portal";

export default function CommunityReferralsPage() {
  usePageTitle("Community referrals");
  const { org, user } = usePortal();
  // The server lets the hospital admin and care managers answer; everyone else on staff only reads.
  const canWork =
    user.role_code === "hospital_admin" || user.role_code === "care_manager";
  return (
    <CommunityReferralsPanel zone={org.timezone || null} canWork={canWork} />
  );
}
