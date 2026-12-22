"use client";

import Link from "next/link";

import { RiskBadge } from "@/features/monitoring/components/RiskBadge";
import { canonicalLevel } from "@/features/monitoring/types";
import { Face } from "@/shared/faces/Face";
import type { FaceKey } from "@/shared/faces/pickFace";
import {
  daysFromShort,
  formatGestationalAgeBrief,
} from "@/shared/lib/gestation";
import { relativeTime } from "@/shared/lib/relativeTime";
import { latestRisk, monthRisk, type PatientListItem } from "../types";

/**
 * The pieces of a patient row, shared by every patient list (the Overview and
 * Quick lookup), so the two lists read the same.
 */

/** Whole years, for the line under a patient's name. */
export function ageFrom(dateOfBirth: string | null): number | null {
  if (!dateOfBirth) return null;
  const born = new Date(`${dateOfBirth}T00:00:00`);
  if (Number.isNaN(born.getTime())) return null;
  const now = new Date();
  const years = now.getFullYear() - born.getFullYear();
  const before =
    now.getMonth() < born.getMonth() ||
    (now.getMonth() === born.getMonth() && now.getDate() < born.getDate());
  return before ? years - 1 : years;
}

/** Her face, name, age and MRN. The ring round the face takes the colour of
 *  her latest risk; the Risk column says the level in words. */
export function PatientWho({
  patient,
  href,
  onOpen,
  faceKey,
}: {
  patient: PatientListItem;
  href: string;
  onOpen?: () => void;
  /** From faceRun, so she never shares a face with the row above. */
  faceKey?: FaceKey;
}) {
  const age = ageFrom(patient.date_of_birth);
  return (
    <div className="mc-who">
      <span
        className="mc-who-face"
        data-risk={canonicalLevel(latestRisk(patient)) ?? "none"}
      >
        <Face
          id={patient.id}
          born={patient.date_of_birth}
          faceKey={faceKey}
          size={46}
        />
      </span>
      <div className="mc-who-text">
        <Link
          href={href}
          className="mc-dtable-primary mc-who-name"
          onClick={onOpen}
        >
          {patient.full_name}
        </Link>
        <span className="mc-who-sub">
          {[age !== null && `${age} years`, patient.mrn || "No MRN"]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </div>
    </div>
  );
}

/** Latest and this-month risk, each tagged so the two can't be mixed up. The
 *  latest is the coloured pill; the month sits under it as quiet text. The
 *  monthly line is left out when the backend does not send it. */
export function RiskCell({ patient }: { patient: PatientListItem }) {
  const latest = latestRisk(patient);
  const month = monthRisk(patient);
  // How long ago the latest level was assessed. Left off when she has never
  // been assessed, since there is nothing to date.
  const ago =
    latest && patient.risk_assessed_at
      ? relativeTime(patient.risk_assessed_at)
      : undefined;
  return (
    <div className="mc-risk-cell">
      <div>
        <RiskBadge level={latest} suffix={ago} />
      </div>
      {month !== undefined && (
        <div>
          <RiskBadge level={month} suffix="This month" />
        </div>
      )}
    </div>
  );
}

/** "7 months", with a thin bar of how far through 40 weeks she is. */
export function PregnancyCell({ patient }: { patient: PatientListItem }) {
  const text = formatGestationalAgeBrief(patient.gestational_age_display);
  const days = daysFromShort(patient.gestational_age_display);
  if (days === null) return <>{text}</>;
  const week = Math.floor(days / 7);
  return (
    <div className="mc-preg">
      <span>{text}</span>
      <span className="mc-preg-line" title={`Week ${week} of 40`}>
        <span className="mc-preg-track" aria-hidden>
          <span style={{ transform: `scaleX(${Math.min(days / 280, 1)})` }} />
        </span>
        <span className="mc-preg-week">Week {week}</span>
      </span>
    </div>
  );
}

/** "OS" for "Dr. Omar Siddiqui". */
function initials(name: string): string {
  return name
    .replace(/^(dr|mr|mrs|ms|miss)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

/** A member of her care team: initials in a small circle, then the name. The
 *  circle's tint tells the roles apart at a glance; the column says which. */
export function StaffName({
  name,
  role,
}: {
  name: string | null | undefined;
  role: "provider" | "care" | "nurse";
}) {
  if (!name) return <>—</>;
  return (
    <span className="mc-staff">
      <span className="mc-staff-mark" data-role={role} aria-hidden>
        {initials(name)}
      </span>
      {name}
    </span>
  );
}
