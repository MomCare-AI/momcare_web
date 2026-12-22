"use client";

import { Send, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ranked } from "@/features/daily-work/days";
import { Filter, Panel, Side, Split } from "@/features/daily-work/parts";
import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { Face } from "@/shared/faces/Face";
import { RankBars, ShareRows } from "@/shared/ui/charts";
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
import s from "./referrals.module.css";

function Row({
  r,
  zone,
  onOpen,
}: {
  r: ReferralRow;
  zone: string | null;
  onOpen: () => void;
}) {
  return (
    <article
      className={s.row}
      aria-label={`Referral for ${r.name ?? "a woman"}`}
    >
      <Face id={r.patient_id ?? r.id} size={46} />
      <div>
        <div className={s.who}>
          {r.name ?? "Name not given"}{" "}
          <span className={`mc-badge ${URGENCY_BADGE[r.urgency]}`}>
            {URGENCY_LABEL[r.urgency]}
          </span>{" "}
          <span className={`mc-badge ${STATUS_BADGE[r.status]}`}>
            {r.status_label}
          </span>
        </div>
        <div className={`${s.line} tabular-nums`}>
          From {r.ngo.name} · sent {formatZoned(r.sent_at, zone)}
          {r.location ? ` · for ${r.location.name}` : ""}
        </div>
        <div className={s.line}>
          {areaText(r.area) || "Area not given"}
          {r.expected_delivery_month
            ? ` · due ${monthText(r.expected_delivery_month)}`
            : ""}
        </div>
        {r.reasons.length > 0 && (
          <ul className={s.signs} aria-label="What the worker found">
            {r.reasons.map((x) => (
              <li key={x.code}>{x.label}</li>
            ))}
          </ul>
        )}
        {r.has_ngo_screening && (
          <div className={s.hint}>
            The NGO&rsquo;s screening is attached: measure her again.
          </div>
        )}
        {r.outcome_reason && (
          <div className={s.line}>{reasonLabel(r.outcome_reason)}</div>
        )}
      </div>
      <div className={s.buttons}>
        {r.status === "enrolled" && r.patient_id && (
          <Link
            href={`/dashboard/patients/${r.patient_id}`}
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

  const [how, setHow] = useState<string | null>(null);
  const rows = q.data?.results ?? [];
  const shown = how ? rows.filter((x) => x.urgency === how) : rows;
  const partial =
    q.data && q.data.count > rows.length
      ? `This page: ${rows.length} of ${q.data.count}`
      : undefined;
  const refilter = (change: () => void) => {
    change();
    setPage(1);
    setHow(null);
  };

  if (q.isError && isFeatureOff(q.error))
    return <p className="mc-alert mc-alert-notice">{FEATURE_OFF_TEXT}</p>;

  const list = (
    <Panel
      flush
      title="Community referrals"
      count={q.data?.count}
      note="Women an NGO's community worker met and asked this hospital to see. What the NGO measured is theirs, not a hospital reading."
      aside={
        <>
          {how && (
            <button
              type="button"
              className="mc-picked"
              onClick={() => setHow(null)}
            >
              Showing {shown.length} of {rows.length}
              <X size={16} strokeWidth={1.9} aria-hidden />
              <span className="sr-only">Show every referral</span>
            </button>
          )}
          <Filter label="Show" htmlFor="ref-status">
            <SelectField
              id="ref-status"
              className="mc-input"
              value={status}
              onChange={(e) => refilter(() => setStatus(e.target.value))}
            >
              {STATUS_FILTERS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectField>
          </Filter>
          <Filter label="Urgency" htmlFor="ref-urgency">
            <SelectField
              id="ref-urgency"
              className="mc-input"
              value={urgency}
              onChange={(e) =>
                refilter(() => setUrgency(e.target.value as Urgency | ""))
              }
            >
              {URGENCY_FILTERS.map((o) => (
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
        <RowSkeleton count={4} variant="plain" />
      ) : q.isError ? (
        <div style={{ padding: "0 24px 8px" }}>
          <p className="mc-alert mc-alert-error" role="alert">
            {q.error instanceof Error
              ? q.error.message
              : "Could not load the referrals."}
          </p>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Send size={20} strokeWidth={1.9} aria-hidden />}
          title="No referrals"
          text="Nothing matches. Change the filters to see others."
        />
      ) : (
        shown.map((x) => (
          <Row key={x.id} r={x} zone={zone} onOpen={() => setOpen(x.id)} />
        ))
      )}
      {q.data && q.data.total_pages > 1 && (
        <div className={s.pages}>
          <Pager
            page={page}
            totalPages={q.data.total_pages}
            count={q.data.count}
            onPage={(next) => {
              setPage(next);
              setHow(null);
            }}
          />
        </div>
      )}
    </Panel>
  );

  return (
    <>
      {rows.length > 0 ? (
        <Split wide="list" filterFirst>
          {list}
          <Side>
            <Panel title="How urgent" note={partial}>
              <ShareRows
                label="Referrals by urgency"
                slices={(["emergency", "urgent", "routine"] as const).map(
                  (key) => ({
                    key,
                    label: URGENCY_LABEL[key],
                    value: rows.filter((x) => x.urgency === key).length,
                    tone:
                      key === "emergency"
                        ? "high"
                        : key === "urgent"
                          ? "medium"
                          : "main",
                  })
                )}
                picked={how}
                onPick={(key) => setHow(how === key ? null : key)}
              />
            </Panel>
            <Panel title="Which NGO sent them" note={partial}>
              <RankBars
                items={ranked(
                  shown,
                  (x) => x.ngo.name,
                  (x) => x.ngo.name
                )}
              />
            </Panel>
          </Side>
        </Split>
      ) : (
        list
      )}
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
