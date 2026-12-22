"use client";

import { useStaffList } from "@/features/staff/hooks/useStaff";
import { Face } from "@/shared/faces/Face";
import { InitialsAvatar } from "@/shared/ui/InitialsAvatar";

/**
 * A clinician's character. Appointments name a clinician by staff id, and the
 * character belongs to her user account, so it is looked up in the staff list;
 * until that is known her initials stand in, never somebody else's face.
 */
export function StaffFace({
  staffId,
  name,
  size,
}: {
  staffId: string;
  name: string;
  size: number;
}) {
  const staff = useStaffList();
  const person = staff.data?.find((x) => x.id === staffId);
  return person ? (
    <Face kind="staff" id={person.user_id} size={size} />
  ) : (
    <InitialsAvatar name={name} size={size} />
  );
}
