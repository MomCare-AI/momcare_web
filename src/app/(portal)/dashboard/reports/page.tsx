"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useLocations } from "@/features/locations/hooks/useLocations";
import { AlertsReport } from "@/features/reports/components/AlertsReport";
import { CareTeamReport } from "@/features/reports/components/CareTeamReport";
import { ClinicalOverview } from "@/features/reports/components/ClinicalOverview";
import type { BranchOption } from "@/features/reports/server/components/PeriodBar";
import {
  SERVER_TABS,
  ServerReportPane,
  type ServerTab,
} from "@/features/reports/server/components/ServerReports";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Loader } from "@/shared/ui/Loader";
import { TabActionsSlot } from "@/shared/ui/TabActions";
import { usePortal } from "../portal";

import s from "./page.module.css";

type Tab = "clinical" | "care-team" | "alerts" | ServerTab;

/** The three tabs built in the browser from the whole roster; hospital administrators only. */
const ADMIN_TABS: { id: Tab; label: string }[] = [
  { id: "clinical", label: "Clinical overview" },
  { id: "care-team", label: "Care team" },
  { id: "alerts", label: "Alerts and escalation" },
];

export default function ReportsPage() {
  usePageTitle("Executive Dashboard");
  const { isHospitalAdmin, user } = usePortal();
  const router = useRouter();
  const locations = useLocations();
  const [tab, setTab] = useState<Tab | null>(null);
  const [actionsSlot, setActionsSlot] = useState<HTMLDivElement | null>(null);

  // A hospital administrator reads the whole hospital. A location manager
  // reads only the branches they manage (the server decides; this only
  // decides what is worth showing). Anyone else who reaches this page by
  // typing the address is sent back to the dashboard.
  const every = locations.data?.results ?? [];
  const managed = every.filter(
    (l) => l.is_active && l.location_manager === user.id
  );
  const isManager = managed.length > 0;
  const allowed = isHospitalAdmin || isManager;
  const deciding = !isHospitalAdmin && locations.isPending;

  useEffect(() => {
    if (!deciding && !allowed) router.replace("/dashboard");
  }, [deciding, allowed, router]);

  if (deciding) return <Loader kind="report" label="Opening your reports" />;
  if (!allowed) return null;

  const branches: BranchOption[] = (isHospitalAdmin ? every : managed).map(
    (l) => ({ id: l.id, name: l.is_active ? l.name : `${l.name} (inactive)` })
  );
  const tabs: { id: Tab; label: string }[] = isHospitalAdmin
    ? [...ADMIN_TABS, ...SERVER_TABS]
    : SERVER_TABS;
  const current: Tab = tab ?? tabs[0].id;
  const serverTab = SERVER_TABS.some((t) => t.id === current)
    ? (current as ServerTab)
    : null;

  return (
    <TabActionsSlot.Provider value={actionsSlot}>
      <div className={`mc-tabs-bar ${s.bar}`}>
        <div className="mc-tabs" role="tablist" aria-label="Report section">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={current === t.id}
              aria-current={current === t.id ? "page" : undefined}
              className="mc-tab"
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="mc-tabs-actions" ref={setActionsSlot} />
      </div>

      {current === "clinical" && <ClinicalOverview />}
      {current === "care-team" && (
        <CareTeamReport isHospitalAdmin={isHospitalAdmin} branches={branches} />
      )}
      {current === "alerts" && <AlertsReport />}
      {serverTab && (
        <ServerReportPane
          tab={serverTab}
          branches={branches}
          isHospitalAdmin={isHospitalAdmin}
        />
      )}
    </TabActionsSlot.Provider>
  );
}
