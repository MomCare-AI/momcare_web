"use client";

import { useState } from "react";
import { Baby, Stethoscope } from "lucide-react";

import { useLocations } from "@/features/locations/hooks/useLocations";
import { RiskBadge } from "@/features/monitoring/components/RiskBadge";
import type { RiskLevel } from "@/features/monitoring/types";
import { Pager } from "@/features/platform-admin/components/Pager";
import { formatDay, formatZoned } from "@/shared/lib/zoned";
import { Loader } from "@/shared/ui/Loader";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import {
  useBirthRecord,
  useNewbornSigns,
  usePncSchedule,
  usePncVisits,
} from "../hooks";
import type { BirthRecord, Discharged, PncVisit } from "../types";
import {
  canCorrectBirth,
  canCorrectVisit,
  dischargeReasonLabel,
  statusLabel,
} from "../words";
import { BirthCard } from "./BirthCard";
import { BirthFormModal } from "./BirthFormModal";
import { DischargeModal } from "./DischargeModal";
import { PncSchedulePanel } from "./PncSchedulePanel";
import { PncVisitModal } from "./PncVisitModal";
import { PncVisitRow } from "./PncVisitRow";
import s from "./postnatal.module.css";

export interface EpisodeFacts {
  status: string;
  discharged_at?: string | null;
  discharge_reason?: string;
  discharge_note?: string;
  outcome_date?: string | null;
}

/**
 * The birth and what follows it: the birth record, the four WHO postnatal contacts, the postnatal visits
 * and the end of her care. Clinicians record; everyone else on the staff reads. Recording the birth turns
 * the episode postnatal and never ends it: only the discharge ends it.
 */
export function PostnatalPanel({
  pregnancyId,
  episode,
  locationName,
  hospitalZone,
  canRecord,
}: {
  pregnancyId: string;
  episode: EpisodeFacts;
  /** The branch she attends: her birth and visits are read on its clock. */
  locationName: string;
  hospitalZone: string | null;
  canRecord: boolean;
}) {
  const active = episode.status === "active";
  const [page, setPage] = useState(1);
  const [birthForm, setBirthForm] = useState<{ birth?: BirthRecord } | null>(
    null
  );
  const [visitForm, setVisitForm] = useState<{ visit?: PncVisit } | null>(null);
  const [ending, setEnding] = useState(false);
  const [notice, setNotice] = useState<{
    text: string;
    risk?: RiskLevel | null;
  } | null>(null);
  const birthQuery = useBirthRecord(pregnancyId);
  const birth = birthQuery.data ?? null;
  const schedule = usePncSchedule(pregnancyId, birth !== null);
  const visits = usePncVisits(pregnancyId, page, birth !== null);
  const signs = useNewbornSigns();
  const locations = useLocations();
  const zone =
    locations.data?.results.find((l) => l.name === locationName)?.timezone ||
    hospitalZone ||
    null;
  const signLabels = Object.fromEntries(
    (signs.data?.signs ?? []).map((s) => [s.code, s.label_en])
  );

  if (birthQuery.isPending)
    return <Loader kind="pulse" label="Loading the birth record" />;
  if (birthQuery.isError)
    return (
      <p className="mc-alert mc-alert-error" role="alert">
        {birthQuery.error instanceof Error
          ? birthQuery.error.message
          : "Could not load the birth record."}
      </p>
    );

  const done = (d: Discharged) => {
    setEnding(false);
    const bands = d.returned_devices.length;
    setNotice({
      text: `Her care episode has ended${bands > 0 ? `; ${bands} band${bands === 1 ? "" : "s"} returned to the hospital` : ""}.`,
    });
  };

  const doneCount = schedule.data
    ? schedule.data.contacts.filter((x) => x.status === "done").length
    : 0;
  const correctBirth = birth && canCorrectBirth(birth, canRecord) && (
    <button
      type="button"
      className="mc-btn-ghost mc-btn-sm"
      onClick={() => setBirthForm({ birth })}
    >
      Correct the birth record
    </button>
  );

  return (
    <div className={s.page}>
      {notice && (
        <p className={`mc-alert mc-alert-success ${s.notice}`} role="status">
          {notice.text}
          {notice.risk ? (
            <>
              {" "}
              Her risk from this reading: <RiskBadge level={notice.risk} />
            </>
          ) : null}
        </p>
      )}

      {birth ? (
        <section className={`${s.birth} mc-tone-main`} aria-label="The birth">
          <BirthCard
            birth={birth}
            zone={zone}
            head={
              <div className={s.head}>
                <div>
                  <h2>The birth</h2>
                  <p>When, where and how she gave birth, and each baby.</p>
                </div>
                {correctBirth}
              </div>
            }
          />
        </section>
      ) : (
        <section className={s.card} aria-label="The birth">
          <div className={s.head}>
            <div>
              <h2>The birth</h2>
              <p>When, where and how she gave birth, and each baby.</p>
            </div>
          </div>
          <div className={s.none}>
            <span className="mc-dot" aria-hidden>
              <Baby size={20} strokeWidth={1.9} />
            </span>
            <span>
              <b>No birth recorded</b>
              {active
                ? "Record the birth when she delivers. Her care then continues as postnatal care until you end it."
                : "No birth was recorded for this pregnancy."}
            </span>
            {active && canRecord && (
              <span className={s.noneAction}>
                <button
                  type="button"
                  className="mc-btn"
                  onClick={() => setBirthForm({})}
                >
                  Record the birth
                </button>
              </span>
            )}
          </div>
        </section>
      )}

      {birth && (
        <>
          <section className={s.card} aria-label="Postnatal contacts">
            <div className={s.head}>
              <div>
                <h2>Postnatal contacts</h2>
                <p>
                  WHO recommends at least four contacts in the first six weeks.
                </p>
              </div>
              {schedule.data && (
                <span className={s.count}>
                  {doneCount} of {schedule.data.contacts.length} done
                </span>
              )}
            </div>
            {schedule.isPending ? (
              <RowSkeleton count={2} variant="plain" />
            ) : schedule.isError ? (
              <p className="mc-alert mc-alert-error" role="alert">
                Could not load the postnatal contacts.
              </p>
            ) : (
              <PncSchedulePanel schedule={schedule.data} zone={zone} />
            )}
          </section>

          <section className={s.card} aria-label="Postnatal visits">
            <div className={s.head}>
              <div>
                <h2>Postnatal visits</h2>
                <p>
                  The vitals taken at a visit become one reading and are scored
                  like any other.
                </p>
              </div>
              {active && canRecord && (
                <button
                  type="button"
                  className="mc-btn"
                  onClick={() => setVisitForm({})}
                >
                  Record a postnatal visit
                </button>
              )}
            </div>
            {visits.isPending ? (
              <RowSkeleton count={2} variant="plain" />
            ) : visits.isError ? (
              <p className="mc-alert mc-alert-error" role="alert">
                Could not load the postnatal visits.
              </p>
            ) : visits.data.results.length === 0 ? (
              <div className={s.none}>
                <span className="mc-dot" aria-hidden>
                  <Stethoscope size={20} strokeWidth={1.9} />
                </span>
                <span>
                  <b>No postnatal visits</b>
                  Nothing has been recorded since the birth.
                </span>
              </div>
            ) : (
              <>
                <ul className={s.visitList}>
                  {visits.data.results.map((v) => (
                    <li key={v.id}>
                      <PncVisitRow
                        visit={v}
                        babies={birth.newborns}
                        zone={zone}
                        signLabels={signLabels}
                        canCorrect={canCorrectVisit(v, canRecord)}
                        onCorrect={() => setVisitForm({ visit: v })}
                      />
                    </li>
                  ))}
                </ul>
                <Pager
                  page={page}
                  totalPages={visits.data.total_pages}
                  count={visits.data.count}
                  onPage={setPage}
                />
              </>
            )}
          </section>
        </>
      )}

      <section
        className={`${s.card} ${s.episode}`}
        aria-label="Her care episode"
      >
        <div className={s.head}>
          <div>
            <h2>Her care episode</h2>
            <p>Ends only when you end it, not when she gives birth.</p>
          </div>
        </div>
        {active ? (
          <>
            <p className={s.episodeText}>
              Her care is open. Ending it stops her reminders and schedules and
              returns a hospital band. The server refuses while she has a live
              alert.
            </p>
            {canRecord && (
              <button
                type="button"
                className="mc-btn-ghost"
                onClick={() => setEnding(true)}
              >
                End her care episode
              </button>
            )}
          </>
        ) : (
          <p className={s.episodeText}>
            Her care ended
            {episode.discharged_at
              ? ` on ${formatZoned(episode.discharged_at, zone)}`
              : ""}{" "}
            as {statusLabel(episode.status).toLowerCase()}
            {episode.outcome_date
              ? ` (${formatDay(episode.outcome_date)})`
              : ""}
            {episode.discharge_reason
              ? `: ${dischargeReasonLabel(episode.discharge_reason).toLowerCase()}`
              : ""}
            .{episode.discharge_note ? ` ${episode.discharge_note}` : ""}
          </p>
        )}
      </section>

      {birthForm && (
        <BirthFormModal
          pregnancyId={pregnancyId}
          birth={birthForm.birth}
          zone={zone}
          onClose={() => setBirthForm(null)}
          onSaved={(_, created) => {
            setBirthForm(null);
            setNotice({
              text: created
                ? "The birth was recorded. Her care is now postnatal."
                : "The birth record was corrected.",
            });
          }}
        />
      )}
      {visitForm && birth && (
        <PncVisitModal
          pregnancyId={pregnancyId}
          visit={visitForm.visit}
          babies={birth.newborns}
          zone={zone}
          onClose={() => setVisitForm(null)}
          onSaved={(v) => {
            const corrected = Boolean(visitForm.visit);
            setVisitForm(null);
            setNotice({
              text: corrected ? "The visit was corrected." : "Visit saved.",
              risk: corrected
                ? null
                : ((v.reading?.risk_level as RiskLevel | null | undefined) ??
                  null),
            });
          }}
        />
      )}
      {ending && (
        <DischargeModal
          pregnancyId={pregnancyId}
          hasBirth={birth !== null}
          zone={zone}
          onClose={() => setEnding(false)}
          onDone={done}
        />
      )}
    </div>
  );
}
