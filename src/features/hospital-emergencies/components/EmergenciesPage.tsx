"use client";

import Link from "next/link";
import { Ambulance, X } from "lucide-react";
import { useState } from "react";

import {
  Figures,
  Filter,
  Foot,
  Panel,
  Queue,
  Split,
} from "@/features/daily-work/parts";
import { lasted } from "@/features/daily-work/when";
import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { Face } from "@/shared/faces/Face";
import { AxisBars, ShareRows } from "@/shared/ui/charts";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";

import {
  longestOpen,
  severityShare,
  stepBars,
  stepOf,
  STEPS,
  typicalSeconds,
} from "../charts";
import { useCases } from "../hooks";
import type { CaseView, HospitalCase } from "../types";
import {
  SEVERITY_BADGE,
  SOURCE_LABEL,
  STATUS_BADGE,
  VIEW_OPTIONS,
  durationText,
  etaText,
  isOpen,
  whoText,
} from "../words";
import { CaseModal } from "./CaseModal";
import { SelectField } from "@/shared/ui/SelectField";
import s from "./emergencies.module.css";

function Row({
  c,
  zone,
  onOpen,
}: {
  c: HospitalCase;
  zone: string | null;
  onOpen: () => void;
}) {
  const eta = isOpen(c) ? etaText(c) : null;
  const step = stepOf(c);
  return (
    <article className={s.case} aria-label={`Emergency for ${whoText(c)}`}>
      {c.patient ? (
        <Face id={c.patient.id} size={46} />
      ) : (
        <span className="mc-dot" data-tone="soft" aria-hidden>
          <Ambulance size={19} strokeWidth={1.9} />
        </span>
      )}
      <div>
        <div className={s.who}>
          {whoText(c)}{" "}
          <span className={SEVERITY_BADGE[c.severity]}>{c.severity_label}</span>{" "}
          <span className={STATUS_BADGE[c.status]}>{c.status_label}</span>
        </div>
        <div className={`${s.line} tabular-nums`}>
          Requested {formatZoned(c.timings.requested_at, zone)} ·{" "}
          {SOURCE_LABEL[c.source]}
        </div>
        {c.responder ? (
          <div className={s.line}>
            Responder: {c.responder.name}
            {c.ambulance ? ` · ${c.ambulance.registration_number}` : ""}
          </div>
        ) : c.status === "requested" ? (
          <div className={s.waiting}>
            {c.transport_escalated_at
              ? "No NGO accepted in time. Arrange transport yourselves."
              : `Waiting for an NGO to accept (offered to ${c.offered_to_ngos}).`}
          </div>
        ) : null}
        {eta && <div className={s.eta}>{eta}</div>}
      </div>
      <div className={s.steps}>
        {step > 0 ? (
          <>
            <div
              className={s.dots}
              data-critical={c.severity === "critical" || undefined}
              aria-hidden
            >
              {STEPS.map((x, i) => (
                <i key={x.status} data-done={i < step || undefined} />
              ))}
            </div>
            <span className={s.stepText}>
              Step {step} of {STEPS.length}
            </span>
          </>
        ) : (
          <span className={s.stepText}>Ended</span>
        )}
      </div>
      <div className={s.buttons}>
        {c.patient && (
          <Link
            href={`/dashboard/patients/${c.patient.id}`}
            className="mc-btn-ghost mc-btn-sm"
          >
            Her record
          </Link>
        )}
        <button type="button" className="mc-btn mc-btn-sm" onClick={onOpen}>
          Open
        </button>
      </div>
    </article>
  );
}

/**
 * This hospital's emergency transport cases: the ones open now, and the ones that ended. A case is requested from a
 * patient's own record; here it is followed, talked about with the ambulance service, closed or cancelled.
 */
export function EmergenciesPage({
  zone,
  initialCaseId = null,
}: {
  zone: string | null;
  initialCaseId?: string | null;
}) {
  const [view, setView] = useState<CaseView>("open");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(initialCaseId);
  const [notice, setNotice] = useState<string | null>(null);
  const [severity, setSeverity] = useState<string | null>(null);
  const q = useCases({ view, page });
  const rows = q.data?.results ?? [];
  const shown = severity ? rows.filter((c) => c.severity === severity) : rows;
  const live = shown.filter(isOpen);
  /** "—" when no case got that far: never a made-up nought. */
  const typical = (step: Parameters<typeof typicalSeconds>[1]) =>
    durationText(typicalSeconds(shown, step)) ?? "—";
  const partial =
    q.data && q.data.count > rows.length
      ? `This page: ${rows.length} of ${q.data.count}`
      : undefined;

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
      {rows.length > 0 && (
        <Split>
          <Panel
            title={
              live.length > 0 ? "Where open cases stand" : "How fast help came"
            }
            note={partial}
          >
            <Figures
              items={[
                {
                  label: "Open now",
                  value: live.length,
                  tone: live.some((c) => c.severity === "critical")
                    ? "high"
                    : undefined,
                },
                {
                  label: "Typical time to accept",
                  value: typical("seconds_to_accept"),
                },
                {
                  label: "Typical time until on scene",
                  value: typical("seconds_to_arrive"),
                },
              ]}
            />
            {live.length > 0 && (
              <AxisBars
                label="Open cases at each step"
                yLabel="Cases"
                height={170}
                bars={stepBars(live)}
                series={[
                  { key: "critical", label: "Critical", tone: "high" },
                  { key: "urgent", label: "Urgent", tone: "medium" },
                ]}
              />
            )}
          </Panel>
          <Panel title="How serious" note={partial}>
            <ShareRows
              label="Cases by how serious they are"
              slices={severityShare(rows)}
              picked={severity}
              onPick={(key) => setSeverity(severity === key ? null : key)}
            />
            <Queue
              title="Waiting longest"
              empty="No case here is still open."
              items={longestOpen(shown, 2).map((c) => ({
                key: c.id,
                face: c.patient ? (
                  <Face id={c.patient.id} size={38} />
                ) : (
                  <span className="mc-dot" data-tone="soft" aria-hidden>
                    <Ambulance size={18} strokeWidth={1.9} />
                  </span>
                ),
                name: whoText(c),
                detail: `${c.severity_label} · ${c.status_label}`,
                time: c.timings.requested_at
                  ? lasted(c.timings.requested_at)
                  : "",
                tone: c.severity === "critical" ? "high" : undefined,
                onOpen: () => setOpen(c.id),
                openLabel: `Open the case of ${whoText(c)}`,
              }))}
            />
            <Foot>
              <Figures
                items={[
                  {
                    label: "Her SOS",
                    value: shown.filter((c) => c.source === "sos").length,
                  },
                  {
                    label: "This hospital",
                    value: shown.filter((c) => c.source === "clinician_request")
                      .length,
                  },
                  {
                    label: "An NGO",
                    value: shown.filter((c) => c.source === "ngo_field").length,
                  },
                ]}
              />
            </Foot>
          </Panel>
        </Split>
      )}
      <Panel
        flush
        title="Emergency transport"
        count={q.data?.count}
        note="Request an ambulance from a patient's own record. Nothing is sent by itself: a person always presses the button."
        aside={
          <>
            {severity && (
              <button
                type="button"
                className="mc-picked"
                onClick={() => setSeverity(null)}
              >
                Showing {shown.length} of {rows.length}
                <X size={16} strokeWidth={1.9} aria-hidden />
                <span className="sr-only">Show every case</span>
              </button>
            )}
            <Filter label="Show" htmlFor="emergency-view">
              <SelectField
                id="emergency-view"
                className="mc-input"
                value={view}
                onChange={(e) => {
                  setView(e.target.value as CaseView);
                  setPage(1);
                  setSeverity(null);
                }}
              >
                {VIEW_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </SelectField>
            </Filter>
          </>
        }
      >
        {q.isPending ? (
          <Loader kind="pulse" label="Loading the cases" />
        ) : q.isError ? (
          <div style={{ padding: "0 24px 8px" }}>
            <p className="mc-alert mc-alert-error" role="alert">
              {q.error instanceof Error
                ? q.error.message
                : "Could not load the cases."}
            </p>
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<Ambulance size={20} strokeWidth={1.9} aria-hidden />}
            title={
              view === "open" ? "No emergency is open" : "No emergencies here"
            }
            text="To request an ambulance, open the patient's record and press Request an ambulance."
          />
        ) : (
          <>
            <div
              className={s.busy}
              aria-busy={q.isPlaceholderData}
              style={{ opacity: q.isPlaceholderData ? 0.55 : 1 }}
            >
              {shown.map((c) => (
                <Row
                  key={c.id}
                  c={c}
                  zone={zone}
                  onOpen={() => setOpen(c.id)}
                />
              ))}
            </div>
            {q.data.total_pages > 1 && (
              <div className={s.pages}>
                <Pager
                  page={page}
                  totalPages={q.data.total_pages}
                  count={q.data.count}
                  onPage={(next) => {
                    setPage(next);
                    setSeverity(null);
                  }}
                  busy={q.isPlaceholderData}
                />
              </div>
            )}
          </>
        )}
      </Panel>
      {open && (
        <CaseModal
          key={open}
          id={open}
          zone={zone}
          onClose={() => setOpen(null)}
          onNotice={setNotice}
        />
      )}
    </>
  );
}
