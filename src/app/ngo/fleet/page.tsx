"use client";

import { useState } from "react";

import { useNgoSettings } from "@/features/ngo/account/hooks";
import { PageHeader, Tabs } from "@/features/ngo/components/ui";
import { AmbulancesTab } from "@/features/ngo/fleet/components/AmbulancesTab";
import { CrewTab } from "@/features/ngo/fleet/components/CrewTab";
import { RotaTab } from "@/features/ngo/rota/components/RotaTab";
import { TrainingTab } from "@/features/ngo/rota/components/TrainingTab";

type Tab = "ambulances" | "crew" | "rota" | "training";

const TABS: { id: Tab; label: string }[] = [
  { id: "ambulances", label: "Ambulances" },
  { id: "crew", label: "Crew" },
  { id: "rota", label: "Rota" },
  { id: "training", label: "Training" },
];

export default function NgoFleetPage() {
  const [tab, setTab] = useState<Tab>("ambulances");
  // The NGO's own country is the default for the base-area pickers.
  const country = useNgoSettings().data?.profile.country_code ?? "PK";

  return (
    <>
      <PageHeader
        title="Fleet"
        subtitle="Your ambulances, the people who crew them, who is on shift and their training. An ambulance on an open case is shown as busy."
      />
      <Tabs tabs={TABS} active={tab} onChange={setTab}>
        {tab === "ambulances" && <AmbulancesTab country={country} />}
        {tab === "crew" && <CrewTab />}
        {tab === "rota" && <RotaTab />}
        {tab === "training" && <TrainingTab />}
      </Tabs>
    </>
  );
}
