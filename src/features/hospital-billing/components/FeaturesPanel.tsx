"use client";

import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useMyFeatures } from "../hooks";
import { dayOn } from "../words";

/** What is switched on for this hospital. Only the MomCare team switches anything, and safety features are always on. */
export function FeaturesPanel({ zone }: { zone: string | null }) {
  const q = useMyFeatures();
  if (q.isPending)
    return (
      <div className="grid gap-2">
        <RowSkeleton count={5} />
      </div>
    );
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

  return (
    <Card>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">Features</h2>
          <p className="mc-card-sub">{detail}</p>
        </div>
      </CardHeader>
      <CardBody>
        <div className="mc-rows">
          {features.map((f) => (
            <article key={f.key} className="mc-row" aria-label={f.label}>
              <div className="mc-main">
                <div className="mc-title">
                  {f.label}{" "}
                  {f.locked ? (
                    <span className="mc-badge mc-badge-info">Always on</span>
                  ) : f.effective ? (
                    <span className="mc-badge mc-badge-stable">On</span>
                  ) : (
                    <span className="mc-badge mc-badge-neutral">Off</span>
                  )}
                </div>
                <div className="mc-meta">{f.description}</div>
                {!f.locked && !f.enabled && f.reason && (
                  <div className="mc-hint">
                    Switched off
                    {f.changed_at
                      ? ` on ${dayOn(f.changed_at, zone)}`
                      : ""}: {f.reason}
                  </div>
                )}
                {!f.locked && f.enabled && !f.effective && (
                  <div className="mc-hint">
                    Off because it needs {f.depends_on.map(label).join(" and ")}
                    , which is off.
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </CardBody>
    </Card>
  );
}
