"use client";

import Link from "next/link";
import { UserX } from "lucide-react";
import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { Panel } from "@/features/reports/components/Panel";
import { Face } from "@/shared/faces/Face";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";

import { useAccountClosures } from "../hooks";
import type { ClosureDecision, ClosureRequest, ClosureStatus } from "../types";
import {
  STATUS_BADGE,
  STATUS_FILTERS,
  STATUS_LABEL,
  personName,
  summaryLines,
} from "../words";
import { DecideModal } from "./DecideModal";
import { SelectField } from "@/shared/ui/SelectField";
import s from "./closures.module.css";

function Row({
  r,
  zone,
  onDecide,
}: {
  r: ClosureRequest;
  zone: string | null;
  onDecide: (d: ClosureDecision) => void;
}) {
  const lines = r.summary ? summaryLines(r.summary) : [];
  return (
    <article
      className={s.request}
      aria-label={`Closure request from ${personName(r)}`}
    >
      {r.patient ? (
        <Face id={r.patient.id} size={52} />
      ) : (
        <span className="mc-dot" data-tone="soft" aria-hidden>
          <UserX size={22} strokeWidth={1.9} />
        </span>
      )}
      <div className={s.body}>
        <b>
          {personName(r)}{" "}
          <span className={STATUS_BADGE[r.status]}>
            {STATUS_LABEL[r.status]}
          </span>
        </b>
        <p>
          {r.account.email}
          {r.account.phone ? ` · ${r.account.phone}` : ""} · asked{" "}
          {formatZoned(r.created_at, zone)}
        </p>
        <p className={s.reason}>Her reason: {r.reason || "none given"}</p>
        {r.patient && (
          <p>
            Her record here: {r.patient.name}
            {r.patient.mrn ? ` · MRN ${r.patient.mrn}` : ""}. It is kept
            whatever is decided.
          </p>
        )}
        {r.decided_at && (
          <p className={s.faint}>
            Decided {formatZoned(r.decided_at, zone)}
            {r.decided_by ? ` by ${r.decided_by.name}` : ""}
            {r.decision_note ? ` · ${r.decision_note}` : ""}
          </p>
        )}
        {lines.length > 0 && <p className={s.faint}>{lines.join(" · ")}</p>}
      </div>
      <div className={s.actions}>
        {r.patient && (
          <Link
            href={`/dashboard/patients/${r.patient.id}`}
            className="mc-btn-ghost mc-btn-sm"
          >
            Her record
          </Link>
        )}
        {r.status === "pending" && (
          <>
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              onClick={() => onDecide("reject")}
            >
              Keep it open
            </button>
            <button
              type="button"
              className="mc-btn-danger mc-btn-sm"
              onClick={() => onDecide("complete")}
            >
              Close the account
            </button>
          </>
        )}
      </div>
    </article>
  );
}

/**
 * Patients who asked, in the app, to close their account. The hospital administrator decides: completing removes her
 * sign-in and keeps her medical record; rejecting keeps the account open and tells her why.
 */
export function AccountClosuresPage({ zone }: { zone: string | null }) {
  const [status, setStatus] = useState<"" | ClosureStatus>("pending");
  const [page, setPage] = useState(1);
  const [deciding, setDeciding] = useState<{
    request: ClosureRequest;
    decision: ClosureDecision;
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const q = useAccountClosures({ status, page });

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
        title="Account closures"
        note="Patients who asked to close their sign-in. Closing removes the sign-in and clears the details on her account; her medical record is kept exactly as it is, because records are never deleted."
        flush
        controls={
          <SelectField
            id="closure-status"
            aria-label="Show"
            className={`mc-input ${s.pick}`}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as "" | ClosureStatus);
              setPage(1);
            }}
          >
            {STATUS_FILTERS.map((o) => (
              <option key={o.label} value={o.value}>
                {o.label}
              </option>
            ))}
          </SelectField>
        }
      >
        {q.isPending ? (
          <Loader label="Loading the requests" />
        ) : q.isError ? (
          <p className={`mc-alert mc-alert-error ${s.inset}`} role="alert">
            {q.error instanceof Error
              ? q.error.message
              : "Could not load the requests."}
          </p>
        ) : q.data.results.length === 0 ? (
          <EmptyState
            icon={<UserX size={20} strokeWidth={1.9} aria-hidden />}
            title="No requests here"
            text="When a patient asks to close her account, it is listed here for you to decide."
          />
        ) : (
          <>
            <div
              className={s.list}
              aria-busy={q.isPlaceholderData}
              style={{ opacity: q.isPlaceholderData ? 0.55 : 1 }}
            >
              {q.data.results.map((r) => (
                <Row
                  key={r.id}
                  r={r}
                  zone={zone}
                  onDecide={(decision) => setDeciding({ request: r, decision })}
                />
              ))}
            </div>
            <div className={s.inset}>
              <Pager
                page={page}
                totalPages={q.data.total_pages}
                count={q.data.count}
                onPage={setPage}
                busy={q.isPlaceholderData}
              />
            </div>
          </>
        )}
      </Panel>
      {deciding && (
        <DecideModal
          key={`${deciding.request.id}-${deciding.decision}`}
          request={deciding.request}
          decision={deciding.decision}
          onClose={() => setDeciding(null)}
          onDone={(text) => {
            setDeciding(null);
            setNotice(text);
          }}
        />
      )}
    </>
  );
}
