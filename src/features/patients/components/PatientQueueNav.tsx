"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import type { queuePosition } from "../patientQueue";

type Position = NonNullable<ReturnType<typeof queuePosition>>;

export function PatientQueueNav({
  position,
  onGo,
}: {
  position: Position;
  onGo: (patientId: string) => void;
}) {
  return (
    <nav aria-label="Patient list navigation" className="mc-pager">
      <button
        type="button"
        className="mc-pager-arrow"
        aria-label="Previous patient"
        disabled={!position.previousId}
        onClick={() => position.previousId && onGo(position.previousId)}
      >
        <ChevronLeft size={17} strokeWidth={2.2} aria-hidden />
      </button>
      <span className="mc-pager-count" aria-live="polite">
        Patient <b>{position.position}</b> of {position.total}
      </span>
      <button
        type="button"
        className="mc-pager-arrow"
        aria-label="Next patient"
        disabled={!position.nextId}
        onClick={() => position.nextId && onGo(position.nextId)}
      >
        <ChevronRight size={17} strokeWidth={2.2} aria-hidden />
      </button>
    </nav>
  );
}
