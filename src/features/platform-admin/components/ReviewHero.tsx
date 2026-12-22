import type { ReactNode } from "react";
import { Check, CircleSlash, X } from "lucide-react";

import type { OrgType } from "../types";
import { OrgDot } from "../ui/parts";
import s from "./reviewHero.module.css";

export interface Step {
  label: string;
  note?: string;
  /** done, waiting for us now, still to come, or ended badly. */
  state: "done" | "now" | "next" | "stopped";
}

/** Who applied, where the application stands, and what can be decided now. */
export function ReviewHero({
  type,
  name,
  badges,
  meta,
  steps,
  children,
  actions,
}: {
  type: OrgType;
  name: string;
  badges: ReactNode;
  meta: string;
  steps: Step[];
  /** What the decision means at this point. */
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className={`mc-tone-ink ${s.hero}`} aria-label="Decision">
      <div className={s.top}>
        <div className={s.who}>
          <OrgDot type={type} />
          <div className={s.names}>
            <h1 className={s.name}>{name}</h1>
            <p className={s.meta}>{meta}</p>
          </div>
        </div>
        <div className={s.badges}>{badges}</div>
      </div>

      <ol className={s.steps}>
        {steps.map((step, i) => (
          <li key={step.label} data-state={step.state}>
            <span className={s.mark} aria-hidden>
              {step.state === "done" ? (
                <Check size={16} strokeWidth={2.6} />
              ) : step.state === "stopped" ? (
                step.label === "Rejected" ? (
                  <X size={16} strokeWidth={2.6} />
                ) : (
                  <CircleSlash size={16} strokeWidth={2.2} />
                )
              ) : (
                i + 1
              )}
            </span>
            <span className={s.stepText}>
              <b>{step.label}</b>
              {step.note && <span>{step.note}</span>}
            </span>
          </li>
        ))}
      </ol>

      <div className={s.foot}>
        <div className={s.words}>{children}</div>
        {actions && <div className={s.actions}>{actions}</div>}
      </div>
    </section>
  );
}
