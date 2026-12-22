"use client";

import { useState } from "react";
import { Stethoscope, UsersRound, Watch, type LucideIcon } from "lucide-react";

import { DeviceLookupTab } from "@/features/lookup/components/DeviceLookupTab";
import { PatientLookupTab } from "@/features/lookup/components/PatientLookupTab";
import { StaffLookupTab } from "@/features/lookup/components/StaffLookupTab";
import s from "@/features/lookup/components/lookup.module.css";
import { usePageTitle } from "@/hooks/usePageTitle";

type Tab = "patients" | "devices" | "staff";

const TABS: { key: Tab; label: string; Icon: LucideIcon }[] = [
  { key: "patients", label: "Patients", Icon: UsersRound },
  { key: "devices", label: "Devices", Icon: Watch },
  { key: "staff", label: "Staff", Icon: Stethoscope },
];

/**
 * Find a patient across every location, look up a device by its serial
 * number, or find a staff member — without leaving this page. Reuses the
 * same list data every other screen already fetches (patients, devices,
 * staff); no new endpoints.
 */
export default function QuickLookupPage() {
  usePageTitle("Quick Lookup");
  const [tab, setTab] = useState<Tab>("patients");

  const areas = (
    <div className={s.areas} role="tablist" aria-label="Look up">
      {TABS.map(({ key, label, Icon }) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={key === tab}
          onClick={() => setTab(key)}
        >
          <Icon size={18} strokeWidth={1.9} aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <>
      {tab === "patients" && <PatientLookupTab areas={areas} />}
      {tab === "devices" && <DeviceLookupTab areas={areas} />}
      {tab === "staff" && <StaffLookupTab areas={areas} />}
    </>
  );
}
