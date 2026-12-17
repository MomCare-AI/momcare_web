"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ClipboardList } from "lucide-react";

import { useWorklist } from "../hooks/usePatients";
import { EmptyState } from "@/shared/ui/EmptyState";
import { formatGestationalAge } from "@/shared/lib/gestation";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

const MotionLink = motion.create(Link);

interface Props {
  assignedToMe: boolean;
}

/**
 * Administrative and care-continuity gaps — a different question from the
 * Attention Queue's clinical severity: "does this case have a gap that has
 * nothing to do with today's vitals being bad?" Deliberately its own list,
 * never merged with the Attention Queue's data, the same way "not assessed"
 * stays visually distinct from "stable" everywhere else in this portal.
 *
 * See docs/worklist-feature-scope.md — the two day-thresholds behind these
 * reasons are administrative defaults, not clinically validated.
 */
export function WorklistPanel({ assignedToMe }: Props) {
  const worklist = useWorklist(assignedToMe);
  // Rows ease in, unless the reader has asked for less motion.
  const reduceMotion = useReducedMotion();

  if (worklist.isPending) {
    return (
      <div>
        <span className="sr-only">Loading worklist…</span>
        <div aria-hidden="true">
          <RowSkeleton count={3} variant="plain" />
        </div>
      </div>
    );
  }

  if (worklist.isError) {
    // An error must never render as "nothing needs attention" - those are
    // opposite claims, same discipline as the Attention Queue.
    return (
      <EmptyState
        title="Worklist unavailable"
        text="This is not a statement that every case is up to date — the list could not be loaded. Refresh to try again."
      />
    );
  }

  const rows = worklist.data?.results ?? [];

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<ClipboardList size={20} strokeWidth={1.9} aria-hidden />}
        title="Nothing outstanding"
        text="No case is missing a recent reading, a recent note, an answered risk history, or a lead clinician right now."
      />
    );
  }

  return (
    <div className="mc-queue">
      {rows.map((row, index) => (
        <MotionLink
          key={row.pregnancy_id}
          href={`/dashboard/patients/${row.patient_id}`}
          className="mc-queue-row"
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: Math.min(index, 8) * 0.03 }}
        >
          <div className="mc-queue-main">
            <div className="mc-queue-top">
              <span className="mc-queue-name">{row.full_name}</span>
              <span className="mc-badge mc-badge-neutral">
                {row.reasons.length} outstanding
              </span>
            </div>
            <div className="mc-queue-reasons">
              {row.reasons.map((reason) => (
                <span key={reason.code}>{reason.detail}</span>
              ))}
            </div>
          </div>
          <div className="mc-queue-meta">
            <span>{formatGestationalAge(row.gestational_age)}</span>
          </div>
        </MotionLink>
      ))}
    </div>
  );
}
