"use client";

import { use } from "react";

import { LabReviewScreen } from "@/features/labs/components/LabReviewScreen";
import { usePageTitle } from "@/hooks/usePageTitle";
import { BackButton } from "@/shared/ui/BackButton";
import { PageBack } from "@/shared/ui/PageTitle";

import { usePortal } from "../../portal";

export default function LabReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { isClinician, isHospitalAdmin } = usePortal();
  usePageTitle("Lab report");
  return (
    <>
      <PageBack>
        <BackButton label="Lab reports" />
      </PageBack>
      <LabReviewScreen id={id} canDecide={isClinician || isHospitalAdmin} />
    </>
  );
}
