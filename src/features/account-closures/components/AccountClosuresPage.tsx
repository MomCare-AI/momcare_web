"use client";

import Link from "next/link";
import { UserX } from "lucide-react";
import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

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
      className="mc-row"
      aria-label={`Closure request from ${personName(r)}`}
      style={{ alignItems: "flex-start" }}
    >
      <div className="mc-main">
        <div className="mc-title">
          {personName(r)}{" "}
          <span className={STATUS_BADGE[r.status]}>
            {STATUS_LABEL[r.status]}
          </span>
        </div>
        <div className="mc-meta">
          {r.account.email}
          {r.account.phone ? ` · ${r.account.phone}` : ""} · asked{" "}
          {formatZoned(r.created_at, zone)}
        </div>
        <div className="mc-meta">Her reason: {r.reason || "none given"}</div>
        {r.patient && (
          <div className="mc-meta">
            Her record here: {r.patient.name}
            {r.patient.mrn ? ` · MRN ${r.patient.mrn}` : ""}. It is kept
            whatever is decided.
          </div>
        )}
        {r.decided_at && (
          <div className="mc-hint">
            Decided {formatZoned(r.decided_at, zone)}
            {r.decided_by ? ` by ${r.decided_by.name}` : ""}
            {r.decision_note ? ` · ${r.decision_note}` : ""}
          </div>
        )}
        {lines.length > 0 && <div className="mc-hint">{lines.join(" · ")}</div>}
      </div>
      <div className="mc-actions" style={{ marginBottom: 0 }}>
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
      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Account closures</h2>
            <p className="mc-card-sub">
              Patients who asked to close their sign-in. Closing removes the
              sign-in and clears the details on her account; her medical record
              is kept exactly as it is, because records are never deleted.
            </p>
          </div>
        </CardHeader>
        <CardBody>
          <div style={{ marginBottom: 14, maxWidth: 240 }}>
            <label className="mc-label" htmlFor="closure-status">
              Show
            </label>
            <SelectField
              id="closure-status"
              className="mc-input"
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
          </div>
          {q.isPending ? (
            <RowSkeleton count={3} />
          ) : q.isError ? (
            <p className="mc-alert mc-alert-error" role="alert">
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
                className="mc-rows transition-opacity duration-200"
                aria-busy={q.isPlaceholderData}
                style={{ opacity: q.isPlaceholderData ? 0.55 : 1 }}
              >
                {q.data.results.map((r) => (
                  <Row
                    key={r.id}
                    r={r}
                    zone={zone}
                    onDecide={(decision) =>
                      setDeciding({ request: r, decision })
                    }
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
