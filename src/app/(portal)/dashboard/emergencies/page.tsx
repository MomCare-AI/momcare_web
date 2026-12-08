"use client";

import { useSearchParams } from "next/navigation";

import { EmergenciesPage } from "@/features/hospital-emergencies/components/EmergenciesPage";
import { usePageTitle } from "@/hooks/usePageTitle";

import { usePortal } from "../portal";

export default function EmergenciesRoute() {
  usePageTitle("Emergency transport");
  const { org } = usePortal();
  // A notification leads here with ?case=<id>: read once, to open that case.
  const initial = useSearchParams().get("case");
  return (
    <EmergenciesPage zone={org.timezone || null} initialCaseId={initial} />
  );
}
