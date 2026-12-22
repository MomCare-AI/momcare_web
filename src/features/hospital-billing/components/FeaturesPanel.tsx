"use client";

import { Check, Lock, Minus } from "lucide-react";

import { Panel } from "@/features/reports/components/Panel";
import { Loader } from "@/shared/ui/Loader";

import { useMyFeatures } from "../hooks";
import { dayOn } from "../words";
import s from "./billing.module.css";

/** What is switched on for this hospital. Only the MomCare team switches anything, and safety features are always on. */
export function FeaturesPanel({ zone }: { zone: string | null }) {
  const q = useMyFeatures();
  if (q.isPending) return <Loader label="Loading the features" />;
  if (q.isError)
    return (
      <p className="mc-alert mc-alert-error" role="alert">
        {q.error instanceof Error
          ? q.error.message
          : "Could not load the features."}
      </p>
    );
  const { features, detail } = q.data;
  const label = (key: string) =>
    features.find((f) => f.key === key)?.label ?? key;

  const on = features.filter((f) => f.locked || f.effective).length;

  return (
    <Panel
      title="Features"
      note={detail}
      controls={
        <span className={s.tally}>
          <b>{on}</b> of {features.length} on
        </span>
      }
    >
      {[
        {
          key: "set",
          title: "Set by the MomCare team",
          rows: features.filter((f) => !f.locked),
        },
        {
          key: "locked",
          title: "Always on: safety and the record",
          rows: features.filter((f) => f.locked),
        },
      ]
        .filter((group) => group.rows.length > 0)
        .map((group) => (
          <div key={group.key} className={s.group}>
            <h3>
              {group.title} <span>{group.rows.length}</span>
            </h3>
            <div className={s.features}>
              {group.rows.map((f) => {
                const state = f.locked ? "locked" : f.effective ? "on" : "off";
                const Icon = f.locked ? Lock : f.effective ? Check : Minus;
                return (
                  <article
                    key={f.key}
                    className={s.feature}
                    aria-label={f.label}
                    data-state={state}
                  >
                    <span className={s.state} aria-hidden>
                      <Icon size={18} strokeWidth={2} />
                    </span>
                    <div>
                      <b>
                        {f.label}{" "}
                        {f.locked ? (
                          <span className="mc-badge mc-badge-info">
                            Always on
                          </span>
                        ) : f.effective ? (
                          <span className="mc-badge mc-badge-info">On</span>
                        ) : (
                          <span className="mc-badge mc-badge-neutral">Off</span>
                        )}
                      </b>
                      <p>{f.description}</p>
                      {!f.locked && !f.enabled && f.reason && (
                        <p className={s.why}>
                          Switched off
                          {f.changed_at
                            ? ` on ${dayOn(f.changed_at, zone)}`
                            : ""}
                          : {f.reason}
                        </p>
                      )}
                      {!f.locked && f.enabled && !f.effective && (
                        <p className={s.why}>
                          Off because it needs{" "}
                          {f.depends_on.map(label).join(" and ")}, which is off.
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ))}
    </Panel>
  );
}
