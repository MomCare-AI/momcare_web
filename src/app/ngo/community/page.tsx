"use client";

import { useState } from "react";

import { PageHeader, Tabs } from "@/features/ngo/components/ui";
import { ChecklistsTab } from "@/features/ngo/community/components/ChecklistsTab";
import { MembersTab } from "@/features/ngo/community/components/MembersTab";
import { ReferralsTab } from "@/features/ngo/community/components/ReferralsTab";
import { SurveysTab } from "@/features/ngo/community/components/SurveysTab";
import { VisitsTab } from "@/features/ngo/community/components/VisitsTab";

type Tab = "members" | "visits" | "referrals" | "checklists" | "surveys";

const TABS: { id: Tab; label: string }[] = [
  { id: "members", label: "Women" },
  { id: "visits", label: "Home visits" },
  { id: "referrals", label: "Referrals" },
  { id: "checklists", label: "Checklists" },
  { id: "surveys", label: "Surveys" },
];

export default function NgoCommunityPage() {
  const [tab, setTab] = useState<Tab>("members");
  return (
    <div className="ngo-stack">
      <PageHeader
        title="Community"
        subtitle="Your own register of the women you serve, kept with her consent and separate from any hospital's records."
      />
      <Tabs tabs={TABS} active={tab} onChange={setTab}>
        {tab === "members" && <MembersTab />}
        {tab === "visits" && <VisitsTab />}
        {tab === "referrals" && <ReferralsTab />}
        {tab === "checklists" && <ChecklistsTab />}
        {tab === "surveys" && <SurveysTab />}
      </Tabs>
    </div>
  );
}
