"use client";

import Link from "next/link";
import { Ambulance } from "lucide-react";
import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useCases } from "../hooks";
import type { CaseView, HospitalCase } from "../types";
import {
  SEVERITY_BADGE,
  SOURCE_LABEL,
  STATUS_BADGE,
  VIEW_OPTIONS,
  etaText,
  isOpen,
  whoText,
} from "../words";
import { CaseModal } from "./CaseModal";
import { SelectField } from "@/shared/ui/SelectField";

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
  return (
    <article
      className="mc-row"
      aria-label={`Emergency for ${whoText(c)}`}
      style={{ alignItems: "flex-start" }}
    >
      <div className="mc-main">
        <div className="mc-title">
          {whoText(c)}{" "}
          <span className={SEVERITY_BADGE[c.severity]}>{c.severity_label}</span>{" "}
          <span className={STATUS_BADGE[c.status]}>{c.status_label}</span>
        </div>
        <div className="mc-meta tabular-nums">
          Requested {formatZoned(c.timings.requested_at, zone)} ·{" "}
          {SOURCE_LABEL[c.source]}
        </div>
        {c.responder ? (
          <div className="mc-meta">
            Responder: {c.responder.name}
            {c.ambulance ? ` · ${c.ambulance.registration_number}` : ""}
          </div>
        ) : c.status === "requested" ? (
          <div className="mc-meta">
            {c.transport_escalated_at
              ? "No NGO accepted in time. Arrange transport yourselves."
              : `Waiting for an NGO to accept (offered to ${c.offered_to_ngos}).`}
          </div>
        ) : null}
        {eta && <div className="mc-hint">{eta}</div>}
      </div>
      <div className="mc-actions" style={{ marginBottom: 0 }}>
        {c.patient && (
          <Link
            href={`/dashboard/patients/${c.patient.id}`}
            className="mc-btn-ghost mc-btn-sm"
          >
            Her record
          </Link>
        )}
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          onClick={onOpen}
        >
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
  const q = useCases({ view, page });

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
      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Emergency transport</h2>
            <p className="mc-card-sub">
              Request an ambulance from a patient&rsquo;s own record. Nothing is
              sent by itself: a high alert only suggests it, and a person always
              presses the button.
            </p>
          </div>
        </CardHeader>
        <CardBody>
          <div style={{ marginBottom: 14, maxWidth: 240 }}>
            <label className="mc-label" htmlFor="emergency-view">
              Show
            </label>
            <SelectField
              id="emergency-view"
              className="mc-input"
              value={view}
              onChange={(e) => {
                setView(e.target.value as CaseView);
                setPage(1);
              }}
            >
              {VIEW_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectField>
          </div>
          {q.isPending ? (
            <RowSkeleton count={3} />
          ) : q.isError ? (
            <p className="mc-alert mc-alert-error" role="alert">
              {q.error instanceof Error
                ? q.error.message
                : "Could not load the cases."}
            </p>
          ) : q.data.results.length === 0 ? (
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
                className="mc-rows transition-opacity duration-200"
                aria-busy={q.isPlaceholderData}
                style={{ opacity: q.isPlaceholderData ? 0.55 : 1 }}
              >
                {q.data.results.map((c) => (
                  <Row
                    key={c.id}
                    c={c}
                    zone={zone}
                    onOpen={() => setOpen(c.id)}
                  />
                ))}
              </div>
              <Pager
                page={page}
                totalPages={q.data.total_pages}
                count={q.data.count}
                onPage={setPage}
                busy={q.isPlaceholderData}
              />
            </>
          )}
        </CardBody>
      </Card>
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
