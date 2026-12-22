"use client";

import Link from "next/link";
import { useState } from "react";

import { useLocations } from "@/features/locations/hooks/useLocations";
import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { Loader } from "@/shared/ui/Loader";
import { Switch } from "@/shared/ui/Switch";

import { useScreenings } from "../hooks";
import type { Screening } from "../types";
import {
  FEATURE_OFF_TEXT,
  NOT_A_DIAGNOSIS,
  SEVERITY_LABEL,
  instrumentsIn,
  isFeatureOff,
  lineText,
  savedText,
  scorePoints,
} from "../words";
import { FollowUpModal } from "./FollowUpModal";
import { ScoreChart } from "./ScoreChart";
import { ScreeningModal } from "./ScreeningModal";
import { FollowUpState, ScreeningRow } from "./ScreeningRow";
import s from "./mood.module.css";

/** The newest screening, large: the score, its line and its band in words. */
function Latest({
  screening: x,
  zone,
}: {
  screening: Screening;
  zone: string | null;
}) {
  const band = x.interpretation.severity_band
    ? SEVERITY_LABEL[x.interpretation.severity_band]
    : null;
  return (
    <section
      className={`${s.latest} mc-tone-main`}
      aria-label="Her latest screening"
    >
      <span>Latest screening</span>
      <h3>
        {x.instrument_name}, {formatZoned(x.completed_at, zone)}
      </h3>
      <p className={s.score}>
        <b>{x.total_score}</b>
        <span>of {x.max_score}</span>
      </p>
      <span>{lineText(x)}</span>
      {band && <span className={s.band}>{band}</span>}
      <FollowUpState screening={x} />
      <small>{NOT_A_DIAGNOSIS}</small>
    </section>
  );
}

/**
 * Her EPDS and PHQ-9 screenings, for clinicians only (a hospital administrator never sees these: the
 * server refuses them). A total at or over the line, or any answer to the question about harming herself,
 * is a prompt to follow up and never a diagnosis; a self-harm answer raises a High alert at once.
 */
export function MentalHealthPanel({
  pregnancyId,
  active,
  locationName,
  hospitalZone,
  canRecord,
}: {
  pregnancyId: string;
  /** A screening can only be recorded while her care episode is open. */
  active: boolean;
  locationName: string;
  hospitalZone: string | null;
  canRecord: boolean;
}) {
  const [page, setPage] = useState(1);
  const q = useScreenings(pregnancyId, page);
  const locations = useLocations();
  const zone =
    locations.data?.results.find((l) => l.name === locationName)?.timezone ||
    hospitalZone ||
    null;
  const [recording, setRecording] = useState(false);
  const [following, setFollowing] = useState<Screening | null>(null);
  const [notice, setNotice] = useState<{ text: string; alert: boolean } | null>(
    null
  );
  const [shown, setShown] = useState<string | null>(null);

  if (q.isPending) return <Loader kind="chat" label="Loading her screenings" />;
  if (q.isError)
    return isFeatureOff(q.error) ? (
      <p className="mc-alert mc-alert-notice">{FEATURE_OFF_TEXT}</p>
    ) : (
      <p className="mc-alert mc-alert-error" role="alert">
        {q.error instanceof Error
          ? q.error.message
          : "Could not load the screenings."}
      </p>
    );

  const list = q.data.results;
  const kinds = instrumentsIn(list);
  const kind = kinds.find((k) => k.code === shown) ?? kinds[0];
  const points = kind ? scorePoints(list, kind.code) : [];
  const newest = [...list].sort((a, b) =>
    b.completed_at.localeCompare(a.completed_at)
  )[0];

  return (
    <div className={s.page}>
      {notice && (
        <p
          className={`mc-alert ${notice.alert ? "mc-alert-error" : "mc-alert-success"} ${s.notice}`}
          role="status"
        >
          {notice.text}{" "}
          {notice.alert && (
            <Link href="/dashboard/alerts" className="mc-link">
              Open the alerts
            </Link>
          )}
        </p>
      )}
      <section className={s.card} aria-label="Mood screenings">
        <div className={s.head}>
          <div>
            <h2>Mood screenings</h2>
            <p>
              EPDS and PHQ-9. {NOT_A_DIAGNOSIS} They are shown to clinicians
              only; she sees her own answers and the date.
            </p>
          </div>
          {canRecord && active && (
            <button
              type="button"
              className="mc-btn"
              onClick={() => setRecording(true)}
            >
              Record a screening
            </button>
          )}
        </div>
        {list.length === 0 ? (
          <p className={s.none}>
            <b>No screenings</b>
            Nothing has been recorded on this pregnancy.
          </p>
        ) : (
          <div className={s.top}>
            <Latest screening={newest} zone={zone} />
            <div>
              <div className={s.chartHead}>
                <h3>Scores over time</h3>
                {kinds.length > 1 && (
                  <Switch
                    label="Questionnaire"
                    options={kinds.map((k) => ({
                      value: k.code,
                      label: k.name,
                    }))}
                    value={kind.code}
                    onChange={setShown}
                  />
                )}
              </div>
              <ScoreChart name={kind.name} points={points} zone={zone} />
              <p className={s.chartNote}>
                Drawn from the screenings on this page. Each questionnaire is on
                its own scale, against its own line.
              </p>
            </div>
          </div>
        )}
      </section>

      {list.length > 0 && (
        <section className={s.card} aria-label="Each screening">
          <div className={s.head}>
            <div>
              <h2>Each screening</h2>
              <p>Newest first, with her answers and what was done.</p>
            </div>
            <span className={s.count}>{q.data.count} in all</span>
          </div>
          <ul className={s.list}>
            {list.map((x) => (
              <li key={x.id}>
                <ScreeningRow
                  screening={x}
                  zone={zone}
                  canFollowUp={canRecord}
                  onFollowUp={() => setFollowing(x)}
                />
              </li>
            ))}
          </ul>
          <Pager
            page={page}
            totalPages={q.data.total_pages}
            count={q.data.count}
            onPage={setPage}
          />
        </section>
      )}

      {recording && (
        <ScreeningModal
          pregnancyId={pregnancyId}
          zone={zone}
          onClose={() => setRecording(false)}
          onSaved={(saved) => {
            setRecording(false);
            setNotice({
              text: savedText(saved),
              alert: saved.interpretation.self_harm_answered,
            });
          }}
        />
      )}
      {following && (
        <FollowUpModal
          screening={following}
          onClose={() => setFollowing(null)}
          onSaved={() => {
            setFollowing(null);
            setNotice({ text: "The follow-up was recorded.", alert: false });
          }}
        />
      )}
    </div>
  );
}
