"use client";

import Link from "next/link";
import { useState } from "react";

import { useLocations } from "@/features/locations/hooks/useLocations";
import { Pager } from "@/features/platform-admin/components/Pager";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useScreenings } from "../hooks";
import type { Screening } from "../types";
import {
  FEATURE_OFF_TEXT,
  NOT_A_DIAGNOSIS,
  isFeatureOff,
  savedText,
} from "../words";
import { FollowUpModal } from "./FollowUpModal";
import { ScreeningModal } from "./ScreeningModal";
import { ScreeningRow } from "./ScreeningRow";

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

  if (q.isPending) return <RowSkeleton count={3} />;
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

  return (
    <>
      {notice && (
        <p
          className={`mc-alert ${notice.alert ? "mc-alert-error" : "mc-alert-success"}`}
          role="status"
          style={{ marginBottom: 14 }}
        >
          {notice.text}{" "}
          {notice.alert && (
            <Link href="/dashboard/alerts" className="mc-link">
              Open the alerts
            </Link>
          )}
        </p>
      )}
      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Mood screenings</h2>
            <p className="mc-card-sub">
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
        </CardHeader>
        <CardBody>
          {q.data.results.length === 0 ? (
            <EmptyState
              title="No screenings"
              text="Nothing has been recorded on this pregnancy."
            />
          ) : (
            <>
              <div className="mc-rows -my-2 [&>.mc-row]:px-0!">
                {q.data.results.map((s) => (
                  <ScreeningRow
                    key={s.id}
                    screening={s}
                    zone={zone}
                    canFollowUp={canRecord}
                    onFollowUp={() => setFollowing(s)}
                  />
                ))}
              </div>
              <Pager
                page={page}
                totalPages={q.data.total_pages}
                count={q.data.count}
                onPage={setPage}
              />
            </>
          )}
        </CardBody>
      </Card>

      {recording && (
        <ScreeningModal
          pregnancyId={pregnancyId}
          zone={zone}
          onClose={() => setRecording(false)}
          onSaved={(s) => {
            setRecording(false);
            setNotice({
              text: savedText(s),
              alert: s.interpretation.self_harm_answered,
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
    </>
  );
}
