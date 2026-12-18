"use client";

import { Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useReferrals } from "../hooks";
import type { ReferralRow, Urgency } from "../types";
import {
  FEATURE_OFF_TEXT,
  STATUS_BADGE,
  STATUS_FILTERS,
  URGENCY_BADGE,
  URGENCY_FILTERS,
  URGENCY_LABEL,
  areaText,
  isFeatureOff,
  monthText,
  reasonLabel,
} from "../words";
import { ReferralDetailModal } from "./ReferralDetailModal";
import { SelectField } from "@/shared/ui/SelectField";

function Row({
  r,
  zone,
  onOpen,
}: {
  r: ReferralRow;
  zone: string | null;
  onOpen: () => void;
}) {
  const signs = r.reasons.map((x) => x.label).join("; ");
  return (
    <article
      className="mc-row"
      aria-label={`Referral for ${r.name ?? "a woman"}`}
      style={{ alignItems: "flex-start" }}
    >
      <div className="mc-main">
        <div className="mc-title">
          {r.name ?? "Name not given"}{" "}
          <span className={`mc-badge ${URGENCY_BADGE[r.urgency]}`}>
            {URGENCY_LABEL[r.urgency]}
          </span>{" "}
          <span className={`mc-badge ${STATUS_BADGE[r.status]}`}>
            {r.status_label}
          </span>
        </div>
        <div className="mc-meta tabular-nums">
          From {r.ngo.name} · sent {formatZoned(r.sent_at, zone)}
          {r.location ? ` · for ${r.location.name}` : ""}
        </div>
        <div className="mc-meta">
          {areaText(r.area) || "Area not given"}
          {r.expected_delivery_month
            ? ` · due ${monthText(r.expected_delivery_month)}`
            : ""}
        </div>
        {signs && <div className="mc-meta">{signs}</div>}
        {r.has_ngo_screening && (
          <div className="mc-hint">
            The NGO&rsquo;s screening is attached: measure her again.
          </div>
        )}
        {r.outcome_reason && (
          <div className="mc-hint">{reasonLabel(r.outcome_reason)}</div>
        )}
      </div>
      <div className="mc-actions" style={{ marginBottom: 0 }}>
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          onClick={onOpen}
        >
          Open
        </button>
        {r.status === "enrolled" && r.patient_id && (
          <Link
            href={`/dashboard/patients/${r.patient_id}`}
            className="mc-btn-ghost mc-btn-sm"
          >
            Her record
          </Link>
        )}
      </div>
    </article>
  );
}

/**
 * Referrals sent by NGOs: the women a community worker met and asked this hospital to see. The list is the
 * inbox; opening one reads its frozen summary, and enrolling her is the normal enrolment form.
 */
export function CommunityReferralsPanel({
  zone,
  canWork,
}: {
  zone: string | null;
  canWork: boolean;
}) {
  const [status, setStatus] = useState("open");
  const [urgency, setUrgency] = useState<Urgency | "">("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const q = useReferrals({ status, urgency, page });

  const filters = (
    <div className="mb-3.5 grid grid-cols-1 gap-3 sm:grid-cols-[repeat(2,minmax(0,220px))]">
      <div>
        <label className="mc-label" htmlFor="ref-status">
          Show
        </label>
        <SelectField
          id="ref-status"
          className="mc-input"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          {STATUS_FILTERS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </SelectField>
      </div>
      <div>
        <label className="mc-label" htmlFor="ref-urgency">
          Urgency
        </label>
        <SelectField
          id="ref-urgency"
          className="mc-input"
          value={urgency}
          onChange={(e) => {
            setUrgency(e.target.value as Urgency | "");
            setPage(1);
          }}
        >
          {URGENCY_FILTERS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </SelectField>
      </div>
    </div>
  );

  if (q.isError && isFeatureOff(q.error))
    return <p className="mc-alert mc-alert-notice">{FEATURE_OFF_TEXT}</p>;

  return (
    <>
      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Community referrals</h2>
            <p className="mc-card-sub">
              Women an NGO&rsquo;s community worker met and asked this hospital
              to see. What the NGO measured is theirs, not a hospital reading.
            </p>
          </div>
        </CardHeader>
        <CardBody>
          {filters}
          {q.isPending ? (
            <RowSkeleton count={4} />
          ) : q.isError ? (
            <p className="mc-alert mc-alert-error" role="alert">
              {q.error instanceof Error
                ? q.error.message
                : "Could not load the referrals."}
            </p>
          ) : q.data.results.length === 0 ? (
            <EmptyState
              icon={<Send size={20} strokeWidth={1.9} aria-hidden />}
              title="No referrals"
              text="Nothing matches. Change the filters to see others."
            />
          ) : (
            <>
              <div className="mc-rows">
                {q.data.results.map((r) => (
                  <Row
                    key={r.id}
                    r={r}
                    zone={zone}
                    onOpen={() => setOpen(r.id)}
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
      {open && (
        <ReferralDetailModal
          id={open}
          zone={zone}
          canWork={canWork}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
