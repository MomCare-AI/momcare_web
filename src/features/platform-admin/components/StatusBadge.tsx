import {
  Building2,
  Check,
  CircleSlash,
  Clock,
  HeartHandshake,
  X,
} from "lucide-react";

import type { OrgType, StatusGroup } from "../types";
import s from "./statusBadge.module.css";

const TONE: Record<StatusGroup, string> = {
  pending: "mc-badge mc-badge-medium",
  approved: "mc-badge mc-badge-stable",
  rejected: "mc-badge mc-badge-critical",
  suspended: "mc-badge mc-badge-neutral",
};

const ICON = {
  pending: Clock,
  approved: Check,
  rejected: X,
  suspended: CircleSlash,
};

/** A status pill: always its word, with an icon that says the same. An approved
 *  organization carries a tick, matching the "Verified by MomCare" wording used
 *  on its detail page. */
export function StatusBadge({
  group,
  label,
}: {
  group: StatusGroup;
  label: string;
}) {
  const Icon = ICON[group];
  return (
    <span className={TONE[group]}>
      <Icon size={13} strokeWidth={2.3} aria-hidden />
      {label}
    </span>
  );
}

/** Hospital or NGO, as a small icon pill: blue and lime, as in the charts. */
export function TypeChip({ type }: { type: OrgType }) {
  const hospital = type === "hospital";
  const Icon = hospital ? Building2 : HeartHandshake;
  return (
    <span className={`mc-badge ${s.type}`} data-type={type}>
      <Icon size={13} strokeWidth={2} aria-hidden />
      {hospital ? "Hospital" : "NGO"}
    </span>
  );
}
