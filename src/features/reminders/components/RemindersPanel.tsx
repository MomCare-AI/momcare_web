"use client";

import { useState } from "react";
import {
  BellRing,
  CalendarClock,
  CircleCheck,
  ShieldCheck,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import { Loader } from "@/shared/ui/Loader";

import { groupReminders, type ReminderGroup } from "../groups";
import { useReminders } from "../hooks";
import type { Reminder } from "../types";
import { FEATURE_OFF_TEXT, STATE_LABEL, isFeatureOff } from "../words";
import { ActionModal } from "./ActionModal";
import { ReminderRow } from "./ReminderRow";
import { ReminderTaskModal } from "./ReminderTaskModal";
import s from "./reminders.module.css";

/** How each group looks: its icon (all in the one soft blue circle; the words tell them apart) and the state whose colour it takes. */
const LOOK: Record<
  ReminderGroup,
  { icon: LucideIcon; tone: string; state: string; note: string }
> = {
  act: {
    icon: TriangleAlert,
    tone: "soft",
    state: "missed",
    note: "Their window has passed",
  },
  due: {
    icon: BellRing,
    tone: "soft",
    state: "due",
    note: "In their window now",
  },
  later: {
    icon: CalendarClock,
    tone: "soft",
    state: "not_yet",
    note: "Not in their window yet",
  },
  closed: {
    icon: CircleCheck,
    tone: "soft",
    state: "done",
    note: "Nothing left to do now",
  },
};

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
  const [only, setOnly] = useState<ReminderGroup | null>(null);

  if (q.isPending) return <Loader kind="water" label="Loading her reminders" />;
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
  const groups = groupReminders(data.reminders);
  // A filter on a group that has since emptied shows everything again.
  const picked = groups.find((g) => g.key === only)?.items.length ? only : null;
  const shown = groups.filter(
    (g) => g.items.length > 0 && (picked === null || g.key === picked)
  );

  return (
    <div className={s.page}>
      {saved && (
        <p className="mc-alert mc-alert-success" role="status">
          {saved}
        </p>
      )}

      <div className={s.intro}>
        {data.gestational_age && (
          <div className={s.week}>
            <span>Her week now</span>
            <b>{data.gestational_age.display}</b>
          </div>
        )}
        <ShieldCheck size={22} strokeWidth={1.9} aria-hidden />
        <p>
          Reminders are worked out from her dates and history. They never
          prescribe, never order a test and never close themselves
          {data.affects_risk_score ? "" : "; they do not change her risk score"}
          . {data.clinical_review}
        </p>
      </div>

      {data.reminders.length === 0 ? (
        <div className={s.empty}>
          <span className="mc-dot" data-tone="soft" aria-hidden>
            <CircleCheck size={20} strokeWidth={1.9} />
          </span>
          <div>
            <b>No reminders</b>
            <span>Nothing applies to this pregnancy.</span>
          </div>
        </div>
      ) : (
        <>
          <div className={s.tiles} role="group" aria-label="Show reminders">
            {groups.map((g) => {
              const look = LOOK[g.key];
              const Icon = look.icon;
              return (
                <button
                  key={g.key}
                  type="button"
                  className={s.tile}
                  aria-pressed={picked === g.key}
                  disabled={g.items.length === 0}
                  onClick={() => setOnly(picked === g.key ? null : g.key)}
                >
                  <span className="mc-dot" data-tone={look.tone} aria-hidden>
                    <Icon size={20} strokeWidth={1.9} />
                  </span>
                  <b>{g.items.length}</b>
                  <span>{g.label}</span>
                </button>
              );
            })}
          </div>

          {shown.map((g) => (
            <section
              key={g.key}
              className={s.group}
              aria-label={g.label}
              data-state={LOOK[g.key].state}
            >
              <div className={s.groupHead}>
                <h2>
                  {g.label}
                  <b>{g.items.length}</b>
                </h2>
                <p>{LOOK[g.key].note}</p>
              </div>
              <ul className={s.list}>
                {g.items.map((r) => (
                  <li key={r.code}>
                    <ReminderRow
                      reminder={r}
                      zone={hospitalZone}
                      sourceTexts={data.sources}
                      canRecord={canRecord}
                      onRecord={() => setActing(r)}
                      onTask={() => setTasking(r)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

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
    </div>
  );
}
