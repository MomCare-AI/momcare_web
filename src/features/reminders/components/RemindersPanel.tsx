"use client";

import { useState } from "react";

import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useReminders } from "../hooks";
import type { Reminder } from "../types";
import { FEATURE_OFF_TEXT, STATE_LABEL, isFeatureOff } from "../words";
import { ActionModal } from "./ActionModal";
import { ReminderRow } from "./ReminderRow";
import { ReminderTaskModal } from "./ReminderTaskModal";

/**
 * The clinical reminders on one pregnancy: what is due, why, and what a clinician has done about it.
 * A reminder never prescribes, orders or closes itself: only a recorded action changes it.
 */
export function RemindersPanel({
  pregnancyId,
  hospitalZone,
  canRecord,
}: {
  pregnancyId: string;
  hospitalZone: string | null;
  /** Clinicians record; everyone else reads. */
  canRecord: boolean;
}) {
  const q = useReminders(pregnancyId);
  const [acting, setActing] = useState<Reminder | null>(null);
  const [tasking, setTasking] = useState<Reminder | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  if (q.isPending) return <RowSkeleton count={4} />;
  if (q.isError)
    return isFeatureOff(q.error) ? (
      <p className="mc-alert mc-alert-notice">{FEATURE_OFF_TEXT}</p>
    ) : (
      <p className="mc-alert mc-alert-error" role="alert">
        {q.error instanceof Error
          ? q.error.message
          : "Could not load the reminders."}
      </p>
    );
  const data = q.data;

  return (
    <>
      <Card style={{ marginBottom: 18 }}>
        <CardBody>
          <p className="mc-note-line" style={{ margin: 0 }}>
            {data.gestational_age ? `${data.gestational_age.display} · ` : ""}
            Reminders are worked out from her dates and history. They never
            prescribe, never order a test and never close themselves
            {data.affects_risk_score
              ? ""
              : "; they do not change her risk score"}
            . {data.clinical_review}
          </p>
          {saved && (
            <p
              className="mc-alert mc-alert-success"
              role="status"
              style={{ marginTop: 12 }}
            >
              {saved}
            </p>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Clinical reminders</h2>
            <p className="mc-card-sub">
              Record what was done so the reminder stops asking.
            </p>
          </div>
        </CardHeader>
        <CardBody>
          {data.reminders.length === 0 ? (
            <EmptyState
              title="No reminders"
              text="Nothing applies to this pregnancy."
            />
          ) : (
            <div className="mc-rows -my-2 [&>.mc-row]:px-0!">
              {data.reminders.map((r) => (
                <ReminderRow
                  key={r.code}
                  reminder={r}
                  zone={hospitalZone}
                  sourceTexts={data.sources}
                  canRecord={canRecord}
                  onRecord={() => setActing(r)}
                  onTask={() => setTasking(r)}
                />
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {acting && (
        <ActionModal
          pregnancyId={pregnancyId}
          reminder={acting}
          zone={hospitalZone}
          onClose={() => setActing(null)}
          onSaved={(r) => {
            setSaved(
              `${acting.label}: now ${STATE_LABEL[r.state].toLowerCase()}.`
            );
            setActing(null);
          }}
        />
      )}
      {tasking && (
        <ReminderTaskModal
          pregnancyId={pregnancyId}
          reminder={tasking}
          zone={hospitalZone}
          onClose={() => setTasking(null)}
          onSaved={() => {
            setSaved(`A task was made from “${tasking.label}”.`);
            setTasking(null);
          }}
        />
      )}
    </>
  );
}
