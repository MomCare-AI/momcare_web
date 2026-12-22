"use client";

import { PanelRow } from "@/features/reports/components/Panel";
import { ClosureCard } from "./ClosureCard";
import { LicenceCard } from "./LicenceCard";

/** The hospital's own account: the licence scan and the way to ask for it to be closed. Hospital admins only. */
export function AccountTab({ zone }: { zone: string | null }) {
  return (
    <PanelRow even>
      <LicenceCard zone={zone} />
      <ClosureCard zone={zone} />
    </PanelRow>
  );
}
