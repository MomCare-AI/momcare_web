"use client";

import { use } from "react";

import { TransferredPatientView } from "@/features/transfers/components/TransferredPatientView";
import { usePageTitle } from "@/hooks/usePageTitle";
import { BackButton } from "@/shared/ui/BackButton";

export default function TransferredPatientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  usePageTitle("Transferred patient");
  return (
    <>
      <BackButton label="Transfers" />
      <TransferredPatientView id={id} />
    </>
  );
}
