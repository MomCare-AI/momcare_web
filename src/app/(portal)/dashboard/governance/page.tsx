"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { usePortal } from "../portal";
import { AccountTab } from "@/features/hospital-account/components/AccountTab";
import { GovernanceStatsHeader } from "@/features/governance/components/GovernanceStatsHeader";
import { ConfidenceThresholdTab } from "@/features/governance/components/ConfidenceThresholdTab";
import { CarePlanPreferencesTab } from "@/features/governance/components/CarePlanPreferencesTab";
import { LocationsTab } from "@/features/governance/components/LocationsTab";
import { NormalRangesTab } from "@/features/governance/components/NormalRangesTab";
import { NoteTemplatesTab } from "@/features/governance/components/NoteTemplatesTab";
import { SecondaryProvidersTab } from "@/features/governance/components/SecondaryProvidersTab";
import { StaffTab } from "@/features/governance/components/StaffTab";
import { StatusLabelsTab } from "@/features/governance/components/StatusLabelsTab";
import { useSecondaryProviders } from "@/features/secondary-providers/hooks/useSecondaryProviders";
import { usePageTitle } from "@/hooks/usePageTitle";
import s from "@/features/governance/components/manage.module.css";

type Tab =
  | "staff"
  | "locations"
  | "providers"
  | "statuses"
  | "notes"
  | "careplans"
  | "confidence"
  | "ranges"
  | "account";

const TABS: { id: Tab; label: string; adminOnly?: boolean }[] = [
  { id: "locations", label: "Locations" },
  { id: "staff", label: "Staff" },
  { id: "providers", label: "Secondary providers" },
  { id: "statuses", label: "Statuses", adminOnly: true },
  { id: "notes", label: "Notes", adminOnly: true },
  { id: "careplans", label: "Care plan preferences", adminOnly: true },
  { id: "confidence", label: "Confidence threshold", adminOnly: true },
  { id: "ranges", label: "Normal ranges", adminOnly: true },
  { id: "account", label: "Account", adminOnly: true },
];

/** On a phone the tabs slide sideways: the open one must be on screen. */
const bringIntoView = (tab: HTMLButtonElement | null) =>
  tab?.scrollIntoView?.({ block: "nearest", inline: "center" });

export default function GovernancePage() {
  usePageTitle("System Governance");
  const { org, isHospitalAdmin } = usePortal();
  const router = useRouter();
  // Hospital admins only; anyone else who types the address is sent back.
  useEffect(() => {
    if (!isHospitalAdmin) router.replace("/dashboard");
  }, [isHospitalAdmin, router]);
  const searchParams = useSearchParams();
  // A citation link (AI Summary's staff mentions) arrives as ?tab=staff&
  // staff=<id> — read once on first render, not kept in sync afterwards,
  // same as every other useState-driven tab here (switching tabs by click
  // doesn't update the URL either).
  const [tab, setTab] = useState<Tab>(() => {
    const requested = searchParams.get("tab");
    return TABS.find((x) => x.id === requested)?.id ?? "locations";
  });
  const [highlightStaffId] = useState(() => searchParams.get("staff"));
  const secondaryProvidersQuery = useSecondaryProviders();

  // Matches the visibility the two separate nav items had before this page
  // existed — "Doctors & Staff" was open to every clinical role, "Hospital"
  // was `adminOnly` (that profile now lives in an edit modal off
  // GovernanceStatsHeader, not a tab — see that component). Merging the nav
  // items into one page must not quietly widen or narrow who can see what,
  // so that split moves here as per-tab gating instead of disappearing.
  //
  // Locations reads open to any hospital staff on the server (a location's
  // own manager needs to see and manage their site without being a hospital
  // admin). Status curation is admin-only, matching the backend's own write
  // rule — unlike Locations/Secondary Providers, there's no reason for a
  // non-admin to see a page they can't act on here. Clinical tag curation
  // was dropped from here entirely (see below) — Statuses now covers that
  // admin-curation role, and ad-hoc tag creation while logging a note still
  // works unchanged (`ClinicalTag`'s own inline get-or-create, untouched).
  const tabs = TABS.filter((x) => isHospitalAdmin || !x.adminOnly).map((x) => ({
    ...x,
    count:
      x.id === "locations"
        ? org.location_count
        : x.id === "staff"
          ? org.staff_count
          : x.id === "providers"
            ? (secondaryProvidersQuery.data?.count ?? 0)
            : undefined,
  }));
  const activeTab = tabs.some((x) => x.id === tab) ? tab : "locations";

  return (
    <>
      <GovernanceStatsHeader />

      <div className={s.tabs} role="tablist" aria-label="Governance section">
        {tabs.map((x) => (
          <button
            key={x.id}
            ref={activeTab === x.id ? bringIntoView : undefined}
            type="button"
            role="tab"
            aria-selected={activeTab === x.id}
            aria-current={activeTab === x.id ? "page" : undefined}
            className="mc-tab"
            onClick={() => setTab(x.id)}
          >
            {x.label}
            {x.count !== undefined && (
              <span className="mc-tab-count">{x.count}</span>
            )}
          </button>
        ))}
      </div>

      {activeTab === "staff" && (
        <StaffTab initialHighlightId={highlightStaffId} />
      )}
      {activeTab === "locations" && <LocationsTab />}
      {activeTab === "providers" && <SecondaryProvidersTab />}
      {activeTab === "statuses" && <StatusLabelsTab />}
      {activeTab === "notes" && <NoteTemplatesTab />}
      {activeTab === "careplans" && <CarePlanPreferencesTab />}
      {activeTab === "confidence" && <ConfidenceThresholdTab />}
      {activeTab === "ranges" && <NormalRangesTab />}
      {activeTab === "account" && <AccountTab zone={org.timezone || null} />}
    </>
  );
}
