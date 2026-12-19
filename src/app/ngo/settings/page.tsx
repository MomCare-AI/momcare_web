"use client";

import { useState } from "react";

import { NotificationsTab } from "@/features/ngo/account/components/NotificationsTab";
import { ProfileTab } from "@/features/ngo/account/components/ProfileTab";
import { SecurityTab } from "@/features/ngo/account/components/SecurityTab";
import { ServiceAreasTab } from "@/features/ngo/account/components/ServiceAreasTab";
import { TeamTab } from "@/features/ngo/account/components/TeamTab";
import { useNgoSettings } from "@/features/ngo/account/hooks";
import { ErrorNote, PageHeader, Tabs } from "@/features/ngo/components/ui";

type Tab = "profile" | "team" | "areas" | "notifications" | "security";

const TABS: { id: Tab; label: string }[] = [
  { id: "profile", label: "Organisation" },
  { id: "team", label: "Team" },
  { id: "areas", label: "Service areas" },
  { id: "notifications", label: "Notifications" },
  { id: "security", label: "Security" },
];

export default function NgoSettingsPage() {
  const { data, isLoading, error } = useNgoSettings();
  const [tab, setTab] = useState<Tab>("profile");

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="Your organisation, team, service areas and notices."
      />
      {/* The tab content goes inside Tabs so a tab can put its own button
          (Team's "Invite a member") on the same row as the tab names. */}
      <Tabs tabs={TABS} active={tab} onChange={setTab}>
        <ErrorNote error={error} />
        {isLoading && <p className="mt-6 text-sm text-slate-500">Loading…</p>}
        {data && tab === "profile" && (
          <ProfileTab profile={data.profile} editable={data.profile_editable} />
        )}
        {data && tab === "team" && (
          <TeamTab canManage={data.members.can_manage} />
        )}
        {data && tab === "areas" && (
          <ServiceAreasTab
            canManage={data.members.can_manage}
            country={data.profile.country_code}
          />
        )}
        {data && tab === "notifications" && (
          <NotificationsTab prefs={data.notification_preferences} />
        )}
        {data && tab === "security" && (
          <SecurityTab canManage={data.members.can_manage} />
        )}
      </Tabs>
    </>
  );
}
