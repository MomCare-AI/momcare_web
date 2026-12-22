"use client";

import { Face } from "@/shared/faces/Face";
import { useStaffList } from "../hooks/useStaff";

/**
 * A member of staff's character. Some records name a person by their staff id
 * and others by their account id; both are looked up here so one person always
 * has one picture.
 */
export function StaffFace({
  staffId,
  userId,
  size,
  className,
}: {
  staffId?: string | null;
  userId?: string | null;
  size?: number;
  className?: string;
}) {
  const staff = useStaffList();
  const person = staff.data?.find(
    (s) => (staffId && s.id === staffId) || (userId && s.user_id === userId)
  );
  const id = person?.user_id ?? userId ?? staffId;
  if (!id) return null;
  return <Face kind="staff" id={id} size={size} className={className} />;
}
