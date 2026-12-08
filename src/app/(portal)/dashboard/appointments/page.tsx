"use client";

import { AppointmentsBoard } from "@/features/appointments/components/AppointmentsBoard";
import { usePageTitle } from "@/hooks/usePageTitle";

import { usePortal } from "../portal";

export default function AppointmentsPage() {
  usePageTitle("Appointments");
  const { org, user, isHospitalAdmin, isClinician } = usePortal();
  return (
    <AppointmentsBoard
      hospitalZone={org.timezone || null}
      myStaffId={user.staff_id ?? undefined}
      isAdmin={isHospitalAdmin}
      isClinician={isClinician}
    />
  );
}
