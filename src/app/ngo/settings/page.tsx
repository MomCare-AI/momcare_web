"use client";

import { useState } from "react";
import { BadgeCheck, Building2 } from "lucide-react";

import { NotificationsTab } from "@/features/ngo/account/components/NotificationsTab";
import { ProfileTab } from "@/features/ngo/account/components/ProfileTab";
import { SecurityTab } from "@/features/ngo/account/components/SecurityTab";
import { ServiceAreasTab } from "@/features/ngo/account/components/ServiceAreasTab";
import { TeamTab } from "@/features/ngo/account/components/TeamTab";
import { useNgoSettings } from "@/features/ngo/account/hooks";
import type { NgoSettings } from "@/features/ngo/account/types";
import { Figures } from "@/features/ngo/components/blocks";
import { ErrorNote, PageHeader, Tabs } from "@/features/ngo/components/ui";
import { useNgoSession } from "@/features/ngo/hooks/useNgoSession";
import { Face } from "@/shared/faces/Face";
import { Loader } from "@/shared/ui/Loader";

type Tab = "profile" | "team" | "areas" | "notifications" | "security";

const TABS: { id: Tab; label: string }[] = [
  { id: "profile", label: "Organisation" },
  { id: "team", label: "Team" },
  { id: "areas", label: "Service areas" },
  { id: "notifications", label: "Notifications" },
  { id: "security", label: "Security" },
];

const ROLE: Record<string, string> = {
  ngo_admin: "Administrator",
  ngo_coordinator: "Coordinator",
};

export default function NgoSettingsPage() {
  const { data, isLoading, error } = useNgoSettings();
  const [tab, setTab] = useState<Tab>("profile");

  return (
    <div className="ngo-stack">
      <PageHeader
        title="Settings"
        subtitle="Your organisation, team, service areas and notices."
      />
      <Me settings={data} />
      {/* The tab content goes inside Tabs so a tab can put its own button
          (Team's "Invite a member") on the same row as the tab names. */}
      <Tabs tabs={TABS} active={tab} onChange={setTab}>
        <ErrorNote error={error} />
        {isLoading && (
          <div className="ngo-waiting">
            <Loader kind="water" label="Loading your settings" />
          </div>
        )}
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
    </div>
  );
}

/** The signed-in person, large, with the organisation they work for. */
function Me({ settings }: { settings: NgoSettings | undefined }) {
  const me = useNgoSession();
  if (!me) return null;
  return (
    <section className="ngo-hero" aria-label="You">
      <Face
        id={me.userId}
        kind="staff"
        crop="bust"
        size={190}
        palette="ngo"
        alive
      />
      <div className="ngo-hero-text">
        <h2>{me.displayName}</h2>
        <p>{me.email}</p>
        <div className="ngo-hero-tags">
          <span className="ngo-tag" data-tone="ink">
            {ROLE[me.roleCode] ?? "Team member"}
          </span>
          <span className="ngo-tag">
            <Building2 size={16} strokeWidth={1.9} aria-hidden />
            {me.organizationName}
          </span>
          {me.badge && (
            <span className="ngo-tag" data-tone="lime">
              <BadgeCheck size={16} strokeWidth={1.9} aria-hidden />
              Checked by MomCare
            </span>
          )}
        </div>
      </div>
      {settings && (
        <Figures
          items={[
            { label: "people in the team", value: settings.members.active },
            {
              label: "accounts switched off",
              value: settings.members.deactivated,
            },
          ]}
        />
      )}
    </section>
  );
}
