import { formatDate } from "@/shared/lib/formatDateTime";
import { formatGestationalAge } from "@/shared/lib/gestation";
import { EmptyState } from "@/shared/ui/EmptyState";

import { RISK_FACTORS, type Pregnancy, pregnancyTone } from "../types";
import s from "./history.module.css";

/** Every pregnancy on her record, newest first, as a line through the years. */
export function PregnancyHistory({
  pregnancies,
}: {
  pregnancies: Pregnancy[];
}) {
  const label = (field: string) =>
    RISK_FACTORS.find((f) => f.field === field)?.label ?? field;

  return (
    <section className={s.panel} aria-label="Pregnancy history">
      <header className={s.head}>
        <h2>Pregnancy history</h2>
        <p>
          Kept permanently. A previous complication is among the strongest
          predictors of the next pregnancy.
        </p>
      </header>
      {pregnancies.length === 0 ? (
        <EmptyState title="Nothing recorded" />
      ) : (
        <ol className={s.line}>
          {pregnancies.map((p) => (
            <li key={p.id} data-status={p.status}>
              <span className={s.year}>
                {p.edd ? new Date(p.edd).getFullYear() : "Undated"}
              </span>
              <article className={s.card}>
                <div className={s.top}>
                  <span
                    className={`mc-badge mc-badge-${pregnancyTone(p.status)}`}
                  >
                    {p.status_display}
                  </span>
                  {p.status === "active" && (
                    <span className={s.age}>
                      {formatGestationalAge(p.gestational_age_display)}
                    </span>
                  )}
                </div>
                <dl className={s.facts}>
                  <div>
                    <dt>Due date</dt>
                    <dd>{p.edd ? formatDate(p.edd) : "Not set"}</dd>
                  </div>
                  <div>
                    <dt>Gravida</dt>
                    <dd>{p.gravida ?? "Not recorded"}</dd>
                  </div>
                  <div>
                    <dt>Para</dt>
                    <dd>{p.para ?? "Not recorded"}</dd>
                  </div>
                  <div>
                    <dt>Risk factors</dt>
                    <dd>{p.present_factors.length}</dd>
                  </div>
                </dl>
                {p.present_factors.length > 0 && (
                  <ul className={s.factors} aria-label="Risk factors">
                    {p.present_factors.map((f) => (
                      <li key={f}>{label(f)}</li>
                    ))}
                  </ul>
                )}
              </article>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
