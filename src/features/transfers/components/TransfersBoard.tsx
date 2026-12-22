"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  Archive,
  Building2,
  ShieldCheck,
  X,
} from "lucide-react";

import { ranked } from "@/features/daily-work/days";
import {
  Figures,
  Filter,
  Panel,
  Side,
  Split,
} from "@/features/daily-work/parts";
import { Pager } from "@/features/platform-admin/components/Pager";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { formatDay } from "@/shared/lib/zoned";
import { Face } from "@/shared/faces/Face";
import { RankBars, ShareRows, type Slice } from "@/shared/ui/charts";
import { EmptyState } from "@/shared/ui/EmptyState";
import { PageHeader } from "@/shared/ui/PageHeader";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useTransferred, useTransfers } from "../hooks";
import type { Transfer, TransferStatus } from "../types";
import { REASONS, STATUS_BADGE } from "../words";
import {
  AcceptModal,
  CancelTransferModal,
  DeclineModal,
  DetailModal,
} from "./TransferModals";
import { SelectField } from "@/shared/ui/SelectField";
import s from "./transfers.module.css";

const REASON_TONES = ["main", "lime", "ink", "green", "soft", "none"] as const;

/** The page's transfers by why she moves, in the form's own words. */
const reasonShare = (rows: Transfer[]): Slice[] =>
  REASONS.map((x, i) => ({
    key: x.value,
    label: x.label,
    value: rows.filter((t) => t.reason === x.value).length,
    tone: REASON_TONES[i],
  })).filter((x) => x.value > 0);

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
    <div className={s.row}>
      <Face id={t.patient_id ?? t.id} size={46} />
      <div>
        <div className={s.name}>
          {t.status === "completed" && incoming && t.patient_id ? (
            <Link
              href={`/dashboard/patients/${t.patient_id}`}
              className={s.name}
            >
              {name}
            </Link>
          ) : (
            name
          )}
        </div>
        <div className={s.line}>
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
        <div className={s.line}>
          {incoming
            ? `From ${t.from_hospital.name}`
            : `To ${t.to_hospital.name}`}{" "}
          · {t.reason_display} · asked by {t.requested_by_name} on{" "}
          {formatDateTime(t.requested_at)}
          {t.requested_location ? ` · branch ${t.requested_location.name}` : ""}
        </div>
        {t.note && <div className={s.quote}>Referral note: “{t.note}”</div>}
        {t.status === "declined" && t.decline_reason && (
          <div className={s.line}>
            Declined by {t.decided_by_name}: {t.decline_reason}
          </div>
        )}
        {t.status === "cancelled" && (
          <div className={s.line}>
            Withdrawn by {t.cancelled_by_name}
            {t.cancel_reason ? `: ${t.cancel_reason}` : ""}
          </div>
        )}
        {t.status === "completed" && (
          <div className={s.line}>
            Moved {formatDateTime(t.completed_at)}
            {t.final_location ? ` to ${t.final_location.name}` : ""}
            {!incoming && t.snapshot_id && (
              <>
                {" · "}
                <Link
                  href={`/dashboard/transfers/history/${t.snapshot_id}`}
                  className={s.copy}
                >
                  Your read-only copy
                </Link>
              </>
            )}
          </div>
        )}
      </div>
      <div className={s.end}>
        <span className={`mc-badge ${STATUS_BADGE[t.status]}`}>
          {t.status_display}
        </span>
        <div className={s.buttons}>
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
    </div>
  );
}

/** What each side sees, step by step. */
function HowItWorks() {
  const steps = [
    {
      Icon: ShieldCheck,
      text: "Until a hospital accepts, it sees only her name, date of birth, a masked ID number and city.",
    },
    {
      Icon: Building2,
      text: "It accepts her into one of its branches, with its own record number.",
    },
    {
      Icon: Archive,
      text: "Her record moves, and the hospital she left keeps a read-only copy.",
    },
  ];
  return (
    <Panel title="How a transfer works">
      <ol className={s.how}>
        {steps.map(({ Icon, text }) => (
          <li key={text}>
            <span className="mc-dot" data-tone="soft" aria-hidden>
              <Icon size={18} strokeWidth={1.9} />
            </span>
            {text}
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function TransferList({ direction }: { direction: "incoming" | "outgoing" }) {
  const [status, setStatus] = useState<TransferStatus | "">(
    direction === "incoming" ? "requested" : ""
  );
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [why, setWhy] = useState<string | null>(null);
  const { data, isPending, isError, error } = useTransfers(
    direction,
    status,
    page
  );
  const rows = data?.results ?? [];
  const shown = why ? rows.filter((t) => t.reason === why) : rows;
  const partial =
    data && data.count > rows.length
      ? `This page: ${rows.length} of ${data.count}`
      : undefined;
  const list = (
    <Panel
      flush
      title={direction === "incoming" ? "Asked of us" : "We asked"}
      count={data?.count}
      aside={
        <>
          {why && (
            <button
              type="button"
              className="mc-picked"
              onClick={() => setWhy(null)}
            >
              Showing {shown.length} of {rows.length}
              <X size={16} strokeWidth={1.9} aria-hidden />
              <span className="sr-only">Show every transfer</span>
            </button>
          )}
          <Filter label="Status" htmlFor={`tr-status-${direction}`}>
            <SelectField
              id={`tr-status-${direction}`}
              className="mc-input"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as TransferStatus | "");
                setPage(1);
                setWhy(null);
              }}
            >
              {STATUSES.map((x) => (
                <option key={x.value} value={x.value}>
                  {x.label}
                </option>
              ))}
            </SelectField>
          </Filter>
        </>
      }
    >
      {isPending ? (
        <RowSkeleton count={3} variant="plain" />
      ) : isError ? (
        <EmptyState
          title="Could not load the transfers"
          text={
            error instanceof Error ? error.message : "Try again in a moment."
          }
        />
      ) : rows.length === 0 ? (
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
      ) : (
        shown.map((t) => <TransferRow key={t.id} t={t} onDialog={setDialog} />)
      )}
      {data && data.total_pages > 1 && (
        <div className={s.pages}>
          <Pager
            page={page}
            totalPages={data.total_pages}
            count={data.count}
            onPage={(next) => {
              setPage(next);
              setWhy(null);
            }}
          />
        </div>
      )}
    </Panel>
  );
  return (
    <>
      <Split wide="list" filterFirst={rows.length > 0}>
        {list}
        <Side>
          {rows.length > 0 && (
            <Panel title="Where they stand" note={partial}>
              <Figures
                items={[
                  {
                    label: "Waiting",
                    value: rows.filter((t) => t.status === "requested").length,
                    tone: rows.some((t) => t.status === "requested")
                      ? "medium"
                      : undefined,
                  },
                  {
                    label: "Completed",
                    value: rows.filter((t) => t.status === "completed").length,
                  },
                ]}
              />
            </Panel>
          )}
          {rows.length > 0 && (
            <Panel title="Why they move" note={partial}>
              <ShareRows
                label="Transfers by reason"
                slices={reasonShare(rows)}
                picked={why}
                onPick={(key) => setWhy(why === key ? null : key)}
              />
            </Panel>
          )}
          <HowItWorks />
        </Side>
      </Split>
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
  const rows = data?.results ?? [];
  const list = (
    <Panel
      flush
      title="Transferred out"
      count={data?.count}
      note="A read-only copy of what you held, kept after each transfer."
      aside={
        <Filter label="Search by name" htmlFor="tr-search-out">
          <input
            maxLength={100}
            id="tr-search-out"
            className={`mc-input ${s.search}`}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </Filter>
      }
    >
      {isPending ? (
        <RowSkeleton count={3} variant="plain" />
      ) : isError ? (
        <EmptyState
          title="Could not load the transferred patients"
          text={
            error instanceof Error ? error.message : "Try again in a moment."
          }
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Archive size={20} strokeWidth={1.9} aria-hidden />}
          title="No patients transferred out"
          text="After a transfer completes, you keep a read-only copy of what you held, here."
        />
      ) : (
        rows.map((p) => (
          <Link
            key={p.id}
            href={`/dashboard/transfers/history/${p.id}`}
            className={s.row}
          >
            <Face id={p.patient_ref || p.id} size={46} />
            <div>
              <div className={s.name}>{p.patient_name}</div>
              <div className={s.line}>
                {[
                  p.date_of_birth ? `Born ${formatDay(p.date_of_birth)}` : null,
                  p.mrn ? `Your MRN ${p.mrn}` : null,
                  p.from_location_name,
                  `moved to ${p.transferred_to_name} on ${formatDateTime(p.transferred_at)}`,
                  `${p.reading_count} readings kept`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            </div>
            <span className="mc-badge mc-badge-neutral">Transferred out</span>
          </Link>
        ))
      )}
      {data && data.total_pages > 1 && (
        <div className={s.pages}>
          <Pager
            page={page}
            totalPages={data.total_pages}
            count={data.count}
            onPage={setPage}
          />
        </div>
      )}
    </Panel>
  );
  return rows.length > 0 ? (
    <Split wide="list">
      {list}
      <Panel title="Where they went">
        <RankBars
          items={ranked(
            rows,
            (p) => p.transferred_to_name,
            (p) => p.transferred_to_name
          )}
        />
      </Panel>
    </Split>
  ) : (
    list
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
      <PageHeader title="Transfers" />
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
