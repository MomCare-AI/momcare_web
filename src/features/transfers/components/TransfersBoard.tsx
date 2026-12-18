"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, Archive } from "lucide-react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { formatDay } from "@/shared/lib/zoned";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { PageHeader } from "@/shared/ui/PageHeader";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useTransferred, useTransfers } from "../hooks";
import type { Transfer, TransferStatus } from "../types";
import { STATUS_BADGE } from "../words";
import {
  AcceptModal,
  CancelTransferModal,
  DeclineModal,
  DetailModal,
} from "./TransferModals";
import { SelectField } from "@/shared/ui/SelectField";

type TabId = "incoming" | "outgoing" | "history";
type Dialog =
  | { kind: "accept" | "decline" | "cancel"; t: Transfer }
  | { kind: "detail"; id: string }
  | null;

const STATUSES: { value: TransferStatus | ""; label: string }[] = [
  { value: "", label: "Any status" },
  { value: "requested", label: "Waiting" },
  { value: "completed", label: "Completed" },
  { value: "declined", label: "Declined" },
  { value: "cancelled", label: "Withdrawn" },
];

function TransferRow({
  t,
  onDialog,
}: {
  t: Transfer;
  onDialog: (d: Dialog) => void;
}) {
  const name =
    `${t.patient_summary.first_name} ${t.patient_summary.last_name}`.trim();
  const incoming = t.direction === "incoming";
  return (
    <div className="mc-row" style={{ alignItems: "flex-start" }}>
      <div className="mc-row-main">
        <div className="mc-row-title">
          {t.status === "completed" && incoming && t.patient_id ? (
            <Link
              href={`/dashboard/patients/${t.patient_id}`}
              className="rounded-sm text-[var(--c-ink)] underline decoration-[var(--c-border-strong)] underline-offset-[3px] transition-colors duration-150 hover:text-[var(--c-teal)] hover:decoration-current"
            >
              {name}
            </Link>
          ) : (
            name
          )}
        </div>
        <div className="mc-row-meta">
          {[
            t.patient_summary.date_of_birth
              ? `Born ${formatDay(t.patient_summary.date_of_birth)}`
              : null,
            t.patient_summary.national_id_masked
              ? `ID ${t.patient_summary.national_id_masked}`
              : null,
            t.patient_summary.city || null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
        <div className="mc-row-meta" style={{ marginTop: 4 }}>
          {incoming
            ? `From ${t.from_hospital.name}`
            : `To ${t.to_hospital.name}`}{" "}
          · {t.reason_display} · asked by {t.requested_by_name} on{" "}
          {formatDateTime(t.requested_at)}
          {t.requested_location ? ` · branch ${t.requested_location.name}` : ""}
        </div>
        {t.note && (
          <div className="mc-row-meta" style={{ marginTop: 4 }}>
            Referral note: “{t.note}”
          </div>
        )}
        {t.status === "declined" && t.decline_reason && (
          <div className="mc-row-meta" style={{ marginTop: 4 }}>
            Declined by {t.decided_by_name}: {t.decline_reason}
          </div>
        )}
        {t.status === "cancelled" && (
          <div className="mc-row-meta" style={{ marginTop: 4 }}>
            Withdrawn by {t.cancelled_by_name}
            {t.cancel_reason ? `: ${t.cancel_reason}` : ""}
          </div>
        )}
        {t.status === "completed" && (
          <div className="mc-row-meta" style={{ marginTop: 4 }}>
            Moved {formatDateTime(t.completed_at)}
            {t.final_location ? ` to ${t.final_location.name}` : ""}
            {!incoming && t.snapshot_id && (
              <>
                {" · "}
                <Link
                  href={`/dashboard/transfers/history/${t.snapshot_id}`}
                  className="font-medium text-[var(--c-teal)] underline-offset-[3px] hover:underline"
                >
                  Your read-only copy
                </Link>
              </>
            )}
          </div>
        )}
      </div>
      <span className={`mc-badge ${STATUS_BADGE[t.status]}`}>
        {t.status_display}
      </span>
      <div className="flex w-full flex-wrap justify-end gap-1.5">
        {t.can_accept && (
          <button
            type="button"
            className="mc-btn mc-btn-sm"
            onClick={() => onDialog({ kind: "accept", t })}
          >
            Accept
          </button>
        )}
        {t.can_decline && (
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={() => onDialog({ kind: "decline", t })}
          >
            Decline
          </button>
        )}
        {t.can_cancel && (
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={() => onDialog({ kind: "cancel", t })}
          >
            Withdraw request
          </button>
        )}
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          onClick={() => onDialog({ kind: "detail", id: t.id })}
        >
          History
        </button>
      </div>
    </div>
  );
}

function TransferList({ direction }: { direction: "incoming" | "outgoing" }) {
  const [status, setStatus] = useState<TransferStatus | "">(
    direction === "incoming" ? "requested" : ""
  );
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<Dialog>(null);
  const { data, isPending, isError, error } = useTransfers(
    direction,
    status,
    page
  );
  return (
    <>
      <div style={{ marginBottom: 12, maxWidth: 240 }}>
        <label className="mc-label" htmlFor={`tr-status-${direction}`}>
          Status
        </label>
        <SelectField
          id={`tr-status-${direction}`}
          className="mc-input"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as TransferStatus | "");
            setPage(1);
          }}
        >
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </SelectField>
      </div>
      <Card>
        {isPending ? (
          <CardBody>
            <RowSkeleton count={3} variant="plain" />
          </CardBody>
        ) : isError ? (
          <CardBody>
            <EmptyState
              title="Could not load the transfers"
              text={
                error instanceof Error
                  ? error.message
                  : "Try again in a moment."
              }
            />
          </CardBody>
        ) : data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              icon={<ArrowLeftRight size={20} strokeWidth={1.9} aria-hidden />}
              title={
                direction === "incoming"
                  ? "Nobody is waiting to be accepted"
                  : "No transfers sent"
              }
              text={
                direction === "incoming"
                  ? "When another hospital asks you to take a mother on, it appears here."
                  : "Start a transfer from a patient's page."
              }
            />
          </CardBody>
        ) : (
          <div className="mc-rows">
            {data.results.map((t) => (
              <TransferRow key={t.id} t={t} onDialog={setDialog} />
            ))}
          </div>
        )}
        {data && data.total_pages > 1 && (
          <div className="border-t border-[var(--c-border-soft)] px-5 pb-3.5">
            <Pager
              page={page}
              totalPages={data.total_pages}
              count={data.count}
              onPage={setPage}
            />
          </div>
        )}
      </Card>
      {dialog?.kind === "accept" && (
        <AcceptModal t={dialog.t} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "decline" && (
        <DeclineModal t={dialog.t} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "cancel" && (
        <CancelTransferModal t={dialog.t} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "detail" && (
        <DetailModal id={dialog.id} onClose={() => setDialog(null)} />
      )}
    </>
  );
}

function TransferredOut() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error } = useTransferred(search, page);
  return (
    <>
      <div style={{ marginBottom: 12, maxWidth: 320 }}>
        <label className="mc-label" htmlFor="tr-search-out">
          Search by name
        </label>
        <input
          maxLength={100}
          id="tr-search-out"
          className="mc-input"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>
      <Card>
        {isPending ? (
          <CardBody>
            <RowSkeleton count={3} variant="plain" />
          </CardBody>
        ) : isError ? (
          <CardBody>
            <EmptyState
              title="Could not load the transferred patients"
              text={
                error instanceof Error
                  ? error.message
                  : "Try again in a moment."
              }
            />
          </CardBody>
        ) : data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              icon={<Archive size={20} strokeWidth={1.9} aria-hidden />}
              title="No patients transferred out"
              text="After a transfer completes, you keep a read-only copy of what you held, here."
            />
          </CardBody>
        ) : (
          <div className="mc-rows">
            {data.results.map((p) => (
              <Link
                key={p.id}
                href={`/dashboard/transfers/history/${p.id}`}
                className="mc-row mc-row-link"
                style={{ color: "inherit" }}
              >
                <div className="mc-row-main">
                  <div className="mc-row-title">{p.patient_name}</div>
                  <div className="mc-row-meta">
                    {[
                      p.date_of_birth
                        ? `Born ${formatDay(p.date_of_birth)}`
                        : null,
                      p.mrn ? `Your MRN ${p.mrn}` : null,
                      p.from_location_name,
                      `moved to ${p.transferred_to_name} on ${formatDateTime(p.transferred_at)}`,
                      `${p.reading_count} readings kept`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
                <span className="mc-badge mc-badge-neutral">
                  Transferred out
                </span>
              </Link>
            ))}
          </div>
        )}
        {data && data.total_pages > 1 && (
          <div className="border-t border-[var(--c-border-soft)] px-5 pb-3.5">
            <Pager
              page={page}
              totalPages={data.total_pages}
              count={data.count}
              onPage={setPage}
            />
          </div>
        )}
      </Card>
    </>
  );
}

/** Patients moving between hospitals: asks waiting for you, asks you sent, and the copies you keep. */
export function TransfersBoard({ canManage }: { canManage: boolean }) {
  const [tab, setTab] = useState<TabId>(canManage ? "incoming" : "history");
  const tabs: { id: TabId; label: string }[] = [
    ...(canManage
      ? ([
          { id: "incoming", label: "Asked of us" },
          { id: "outgoing", label: "We asked" },
        ] as { id: TabId; label: string }[])
      : []),
    { id: "history", label: "Transferred out" },
  ];
  return (
    <>
      <PageHeader
        title="Transfers"
        description="Move a mother to another hospital, or take one on. Until a hospital accepts, it sees only her name, date of birth, a masked ID number and city. Once it accepts, her record moves and you keep a read-only copy."
      />
      <nav
        className="mc-tabs"
        aria-label="Transfer views"
        style={{ marginBottom: 12 }}
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className="mc-tab"
            aria-current={tab === t.id ? "page" : undefined}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>
      {tab === "incoming" && <TransferList direction="incoming" />}
      {tab === "outgoing" && <TransferList direction="outgoing" />}
      {tab === "history" && <TransferredOut />}
    </>
  );
}
