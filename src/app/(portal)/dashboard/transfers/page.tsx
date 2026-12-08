"use client";

import { TransfersBoard } from "@/features/transfers/components/TransfersBoard";
import { usePageTitle } from "@/hooks/usePageTitle";

import { usePortal } from "../portal";

export default function TransfersPage() {
  usePageTitle("Transfers");
  const { user, isHospitalAdmin } = usePortal();
  // Asking and answering is for the hospital's administrators and care managers; every role can read its copies.
  return (
    <TransfersBoard
      canManage={isHospitalAdmin || user.role_code === "care_manager"}
    />
  );
}
