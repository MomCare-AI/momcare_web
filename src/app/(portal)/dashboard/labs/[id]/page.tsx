"use client";

import { use } from "react";

import { LabReviewScreen } from "@/features/labs/components/LabReviewScreen";
import { usePageTitle } from "@/hooks/usePageTitle";
import { BackButton } from "@/shared/ui/BackButton";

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
      <BackButton label="Lab reports" />
      <LabReviewScreen id={id} canDecide={isClinician || isHospitalAdmin} />
    </>
  );
}
