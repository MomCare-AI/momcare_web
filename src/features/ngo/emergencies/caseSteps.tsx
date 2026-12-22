import type { CaseStatus } from "./types";

/** The way of a case, from her call to the hospital's door. */
const STEPS: { status: CaseStatus; label: string }[] = [
  { status: "requested", label: "Asked" },
  { status: "accepted", label: "Accepted" },
  { status: "dispatched", label: "Ambulance sent" },
  { status: "en_route", label: "On the way" },
  { status: "arrived", label: "With her" },
  { status: "handed_to_hospital", label: "At the hospital" },
];

/** How many steps are done: 1 when it was only asked, all once it is closed. */
export function stepsDone(status: CaseStatus): number {
  if (status === "closed") return STEPS.length;
  return STEPS.findIndex((s) => s.status === status) + 1;
}

/** The steps as a line that fills up. A cancelled case has stopped, so none. */
export function CaseProgress({ status }: { status: CaseStatus }) {
  if (status === "cancelled") return null;
  const done = stepsDone(status);
  return (
    <ol className="ngo-steps" aria-label={`Step ${done} of ${STEPS.length}`}>
      {STEPS.map((s, i) => (
        <li
          key={s.status}
          data-state={i < done - 1 ? "done" : i === done - 1 ? "now" : "next"}
        >
          <i aria-hidden />
          <span>{s.label}</span>
        </li>
      ))}
    </ol>
  );
}
