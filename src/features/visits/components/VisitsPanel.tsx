"use client";

import { useMemo, useState } from "react";
import { Stethoscope } from "lucide-react";

import { useLocations } from "@/features/locations/hooks/useLocations";
import { RiskBadge } from "@/features/monitoring/components/RiskBadge";
import type { RiskLevel } from "@/features/monitoring/types";
import { Pager } from "@/features/platform-admin/components/Pager";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useAncSchedule, useVisits } from "../hooks";
import type { Visit } from "../types";
import { FEATURE_OFF_TEXT, canCorrect, isFeatureOff } from "../words";
import { SchedulePanel } from "./SchedulePanel";
import { VisitFormModal } from "./VisitFormModal";
import { VisitRow } from "./VisitRows";
import { WeightGainPanel } from "./WeightGainPanel";
import s from "./visits.module.css";

/**
 * Her antenatal visits: the WHO contact plan, weight gain, and each visit
 * recorded. Clinicians record and may correct a visit for 24 hours; everyone
 * else on the staff reads.
 */
export function VisitsPanel({
  pregnancyId,
  locationName,
  hospitalZone,
  weeks,
  canRecord,
  postnatal = false,
}: {
  pregnancyId: string;
  /** The branch she attends: her visits are read on its clock. */
  locationName: string;
  hospitalZone: string | null;
  weeks: number | null;
  canRecord: boolean;
  /** After the birth an antenatal visit is refused (409 postnatal_phase); a
   *  postnatal visit is recorded on the Birth & postnatal tab. Review batch 42. */
  postnatal?: boolean;
}) {
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<{ visit?: Visit } | null>(null);
  const [saved, setSaved] = useState<Visit | null>(null);
  const visits = useVisits(pregnancyId, page);
  const schedule = useAncSchedule(pregnancyId);
  const locations = useLocations();
  const zone =
    locations.data?.results.find((l) => l.name === locationName)?.timezone ||
    hospitalZone ||
    null;
  // What each check-up item is called in her plan, so a visit names it in words.
  const labels = useMemo(() => {
    const out: Record<string, string> = {};
    for (const item of schedule.data?.checklist_summary ?? [])
      out[item.code] = item.label;
    for (const c of schedule.data?.contacts ?? [])
      for (const item of c.checklist) out[item.code] = item.label;
    return out;
  }, [schedule.data]);

  if (isFeatureOff(visits.error))
    return <p className="mc-alert mc-alert-notice">{FEATURE_OFF_TEXT}</p>;

  const risk = saved?.reading?.risk_level as RiskLevel | null | undefined;

  return (
    <>
      <Card style={{ marginBottom: 18 }}>
        <CardBody className={s.introBody}>
          <div className={s.intro}>
            <p className={s.introText}>
              <span className={s.icon} aria-hidden>
                <Stethoscope size={19} strokeWidth={1.9} />
              </span>
              Face-to-face antenatal contacts. The vitals taken at a visit
              become one reading and are scored like any other.
            </p>
            {canRecord && postnatal && (
              <p className={s.introSide}>
                The baby is born: record postnatal visits on the Birth &amp;
                postnatal tab.
              </p>
            )}
            {canRecord && !postnatal && (
              <button
                type="button"
                className="mc-btn"
                onClick={() => setForm({})}
              >
                Record a visit
              </button>
            )}
          </div>
          {saved && (
            <p
              className="mc-alert mc-alert-success"
              role="status"
              style={{ marginTop: 12 }}
            >
              Visit saved.
              {risk ? (
                <>
                  {" "}
                  Her risk from this reading: <RiskBadge level={risk} />
                </>
              ) : null}
            </p>
          )}
        </CardBody>
      </Card>

      <SchedulePanel pregnancyId={pregnancyId} />
      <WeightGainPanel pregnancyId={pregnancyId} />

      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Visits</h2>
            <p className="mc-card-sub">
              Newest first. A visit can be corrected for 24 hours, then it is
              read-only.
            </p>
          </div>
        </CardHeader>
        <CardBody>
          {visits.isPending ? (
            <RowSkeleton count={3} />
          ) : visits.isError ? (
            <p className="mc-alert mc-alert-error" role="alert">
              {visits.error instanceof Error
                ? visits.error.message
                : "Could not load the visits."}
            </p>
          ) : visits.data.results.length === 0 ? (
            <EmptyState
              icon={<Stethoscope size={24} strokeWidth={1.8} />}
              title="No visits yet"
              text="Record the first antenatal visit to start her check-up plan."
            />
          ) : (
            <>
              <div className="mc-rows -my-2 [&>.mc-row]:px-0!">
                {visits.data.results.map((v) => (
                  <VisitRow
                    key={v.id}
                    visit={v}
                    zone={zone}
                    labels={labels}
                    canCorrect={canCorrect(v, canRecord)}
                    onCorrect={() => setForm({ visit: v })}
                  />
                ))}
              </div>
              <Pager
                page={visits.data.page}
                totalPages={visits.data.total_pages}
                count={visits.data.count}
                onPage={setPage}
              />
            </>
          )}
        </CardBody>
      </Card>

      {form && (
        <VisitFormModal
          pregnancyId={pregnancyId}
          visit={form.visit}
          zone={zone}
          weeks={weeks}
          schedule={schedule.data}
          onClose={() => setForm(null)}
          onSaved={(v) => {
            setSaved(v);
            setForm(null);
          }}
        />
      )}
    </>
  );
}
