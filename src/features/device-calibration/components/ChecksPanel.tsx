"use client";

import { Gauge, Plus, Watch } from "lucide-react";
import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { Panel } from "@/features/reports/components/Panel";
import { Face } from "@/shared/faces/Face";
import { formatZoned } from "@/shared/lib/zoned";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";

import { useChecks, useRematch } from "../hooks";
import type { CalibrationCheck, CheckFilters } from "../types";
import {
  MATCH_FILTERS,
  MATCH_TEXT,
  METHODS,
  bandText,
  cuffText,
  differenceText,
  gapText,
} from "../words";
import { RecordCheckModal } from "./RecordCheckModal";
import { VoidModal } from "./VoidModal";
import { SelectField } from "@/shared/ui/SelectField";
import s from "./calibration.module.css";

function Row({
  c,
  zone,
  canWork,
  onVoid,
}: {
  c: CalibrationCheck;
  zone: string | null;
  canWork: boolean;
  onVoid: () => void;
}) {
  const rematch = useRematch();
  const method =
    METHODS.find((m) => m.value === c.reference_method)?.label ??
    c.reference_method;
  const band = bandText(c);
  const gap = gapText(c.bp_gap_seconds);
  const waiting = c.match_status === "no_window" && !c.is_voided;
  return (
    <article
      className={s.check}
      aria-label={`Check on ${formatZoned(c.measured_at, zone)} for ${c.device_serial}`}
      data-voided={c.is_voided ? "true" : undefined}
    >
      <div className={s.who}>
        {c.patient ? (
          <Face id={c.patient} size={46} />
        ) : (
          <span className="mc-dot" data-tone="soft" aria-hidden>
            <Watch size={19} strokeWidth={1.9} />
          </span>
        )}
        <div className={s.whoText}>
          <div className={s.name}>
            {c.device_serial}
            {c.patient_name ? ` · ${c.patient_name}` : ""}
          </div>
          <div className={s.line}>
            {formatZoned(c.measured_at, zone)} ·{" "}
            {c.device_model_name || "Model not named"}
            {c.firmware ? ` · firmware ${c.firmware}` : ""}
          </div>
          <div className={s.line}>
            Recorded by{" "}
            {c.recorded_by_name || "someone no longer at this hospital"}
          </div>
          {c.notes && <div className={s.line}>Notes: {c.notes}</div>}
        </div>
      </div>

      <dl className={s.values}>
        <div>
          <dt>Cuff</dt>
          <dd>{cuffText(c)}</dd>
          <dd className={s.small}>
            {c.reference_device} · {method}
          </dd>
        </div>
        {band && (
          <div data-tone="soft">
            <dt>Band</dt>
            <dd>{band}</dd>
            {gap && <dd className={s.small}>{gap}</dd>}
          </div>
        )}
        {band && differenceText(c) && (
          <div data-tone="leaf">
            <dt>Difference</dt>
            <dd>{differenceText(c)}</dd>
            <dd className={s.small}>Band minus cuff</dd>
          </div>
        )}
        {c.match_status === "matched" && !band && (
          <p className={s.said}>
            The band&apos;s window had no blood pressure or pulse to compare.
          </p>
        )}
        {waiting && (
          <p className={s.said}>
            The band has not uploaded readings for this time yet. Look again
            after its phone has synced.
          </p>
        )}
        {c.is_voided && (
          <p className={s.said}>
            Voided{c.voided_at ? ` ${formatZoned(c.voided_at, zone)}` : ""}:{" "}
            {c.void_reason}
          </p>
        )}
      </dl>

      <div className={s.actions}>
        {c.is_voided ? (
          <span className="mc-badge mc-badge-neutral">Voided</span>
        ) : (
          <span className={MATCH_TEXT[c.match_status].badge}>
            {MATCH_TEXT[c.match_status].label}
          </span>
        )}
        {canWork && !c.is_voided && (
          <span className={s.buttons}>
            {waiting && (
              <button
                type="button"
                className="mc-btn mc-btn-sm"
                disabled={rematch.isPending}
                onClick={() => rematch.mutate(c.id)}
              >
                {rematch.isPending ? "Looking…" : "Look again"}
              </button>
            )}
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              onClick={onVoid}
            >
              Void
            </button>
          </span>
        )}
      </div>
      {rematch.isError && (
        <div className={`mc-alert mc-alert-error ${s.problem}`} role="alert">
          {rematch.error instanceof Error
            ? rematch.error.message
            : "Could not look again."}
        </div>
      )}
    </article>
  );
}

/** The cuff checks this hospital has recorded, newest first. Clinicians record and void; the hospital admin reads. */
export function ChecksPanel({
  zone,
  canWork,
}: {
  zone: string | null;
  canWork: boolean;
}) {
  const [filters, setFilters] = useState<CheckFilters>({
    match_status: "",
    include_voided: false,
    page: 1,
  });
  const [recording, setRecording] = useState(false);
  const [voiding, setVoiding] = useState<CalibrationCheck | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const q = useChecks(filters);

  return (
    <>
      {notice && (
        <p
          className="mc-alert mc-alert-success"
          role="status"
          style={{ marginBottom: 14 }}
        >
          {notice}
        </p>
      )}
      <Panel
        title="Cuff checks"
        note="A reference cuff measured beside the band, and how the band's window compares."
        controls={
          <>
            <label className="mc-check">
              <input
                type="checkbox"
                checked={filters.include_voided}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    include_voided: e.target.checked,
                    page: 1,
                  })
                }
              />
              Include voided checks
            </label>
            <div className={s.filter}>
              <label className="mc-label" htmlFor="cc-filter">
                Show
              </label>
              <SelectField
                id="cc-filter"
                className="mc-input"
                value={filters.match_status}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    match_status: e.target
                      .value as CheckFilters["match_status"],
                    page: 1,
                  })
                }
              >
                {MATCH_FILTERS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </SelectField>
            </div>
            {canWork && (
              <button
                type="button"
                className="mc-btn"
                onClick={() => setRecording(true)}
              >
                <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
                Record a check
              </button>
            )}
          </>
        }
      >
        {q.isPending ? (
          <Loader kind="band" label="Loading the checks" />
        ) : q.isError ? (
          <p className="mc-alert mc-alert-error" role="alert">
            {q.error instanceof Error
              ? q.error.message
              : "Could not load the checks."}
          </p>
        ) : q.data.results.length === 0 ? (
          <EmptyState
            icon={<Gauge size={20} strokeWidth={1.9} aria-hidden />}
            title="No checks"
            text={
              canWork
                ? "Record one when a band is on a patient and a reference cuff is to hand."
                : "No check matches."
            }
          />
        ) : (
          <>
            <div className={s.checks}>
              {q.data.results.map((c) => (
                <Row
                  key={c.id}
                  c={c}
                  zone={zone}
                  canWork={canWork}
                  onVoid={() => setVoiding(c)}
                />
              ))}
            </div>
            <Pager
              page={filters.page}
              totalPages={q.data.total_pages}
              count={q.data.count}
              onPage={(page) => setFilters({ ...filters, page })}
            />
          </>
        )}
      </Panel>
      {recording && (
        <RecordCheckModal
          zone={zone}
          onClose={() => setRecording(false)}
          onSaved={(matched) => {
            setRecording(false);
            setNotice(
              matched
                ? "The check was saved and matched to the band's readings."
                : "The check was saved. The band has no readings for that time yet; use Look again once it has synced."
            );
          }}
        />
      )}
      {voiding && (
        <VoidModal
          check={voiding}
          onClose={() => setVoiding(null)}
          onDone={() => {
            setVoiding(null);
            setNotice(
              "The check was voided. It no longer counts in any report."
            );
          }}
        />
      )}
    </>
  );
}
