"use client";

import { usePageGone } from "@/features/platform-admin/hooks/usePageGone";
import { useState } from "react";

import { DecisionModal } from "@/features/platform-admin/components/DecisionModal";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { Pager } from "@/features/platform-admin/components/Pager";
import { fmtDateTime } from "@/features/platform-admin/components/format";
import {
  useClosures,
  useDecideClosure,
} from "@/features/platform-admin/closures/hooks";
import type {
  ClosureRequest,
  ClosureStatus,
} from "@/features/platform-admin/closures/types";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { TagChip } from "@/shared/ui/TagChip";

type Filter = "" | ClosureStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "pending", label: "Waiting" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
  { value: "", label: "All" },
];

const BADGE: Record<ClosureStatus, string> = {
  pending: "mc-badge mc-badge-medium",
  completed: "mc-badge mc-badge-neutral",
  rejected: "mc-badge mc-badge-stable",
};

const LABEL: Record<ClosureStatus, string> = {
  pending: "Waiting",
  completed: "Completed",
  rejected: "Rejected",
};

/** What was done to the account, in words (shown once a request is completed). */
function summaryLines(s: NonNullable<ClosureRequest["summary"]>): string[] {
  const out: string[] = [];
  if (s.sessions_ended !== undefined)
    out.push(`${s.sessions_ended} sign-in sessions ended`);
  if (s.account_fields_cleared !== undefined) {
    // A list of field names from the server: count it, never print it.
    const cleared = Array.isArray(s.account_fields_cleared)
      ? s.account_fields_cleared.length
      : s.account_fields_cleared;
    out.push(`${cleared} account details cleared`);
  }
  if (s.profile_cleared) out.push("Profile details cleared");
  if (s.join_requests_withdrawn !== undefined)
    out.push(`${s.join_requests_withdrawn} join requests withdrawn`);
  if (s.account_contacts_deactivated !== undefined)
    out.push(`${s.account_contacts_deactivated} emergency contacts removed`);
  if (s.clinical_record === "retained")
    out.push("Medical record kept unchanged");
  return out;
}

export default function AccountClosuresPage() {
  const [status, setStatus] = useState<Filter>("pending");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<{
    row: ClosureRequest;
    decision: "complete" | "reject";
  } | null>(null);
  const { notice, show, clear } = useDecisionNotice();
  const decide = useDecideClosure();
  const { data, isPending, isError, error, isPlaceholderData } = useClosures(
    status,
    page
  );
  usePageGone(error, page, setPage);

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Account closures</h1>
          <p className="mc-sub">
            Women who registered in the app but were never enrolled at a
            hospital and asked to close their account. A hospital decides for
            its own patients; those are not listed here. Completing a request
            removes the sign-in and keeps any medical record unchanged.
          </p>
        </div>
      </div>
      <DecisionNotice message={notice} onClose={clear} />

      <div
        style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}
      >
        {FILTERS.map((f) => (
          <TagChip
            key={f.label}
            label={f.label}
            active={status === f.value}
            onClick={() => {
              setStatus(f.value);
              setPage(1);
            }}
          />
        ))}
      </div>

      <Card>
        {isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={3} variant="plain" />
            </div>
          </CardBody>
        ) : isError ? (
          <CardBody>
            <EmptyState
              title="Could not load the requests"
              text={error?.message ?? "Try again in a moment."}
            />
          </CardBody>
        ) : data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              title="No requests here"
              text="Requests from women with no hospital will be listed here."
            />
          </CardBody>
        ) : (
          <div
            className="mc-rows"
            aria-busy={isPlaceholderData}
            style={{ opacity: isPlaceholderData ? 0.55 : 1 }}
          >
            {data.results.map((r) => (
              <div key={r.id} className="mc-row">
                <div className="mc-row-main">
                  <div
                    className="mc-row-title"
                    style={{
                      display: "flex",
                      gap: 10,
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    {r.account.name || r.account.email}
                    <span className={BADGE[r.status]}>{LABEL[r.status]}</span>
                  </div>
                  <div className="mc-row-meta">
                    {r.account.email}
                    {r.account.phone && <> · {r.account.phone}</>}
                    {" · "}Asked {fmtDateTime(r.created_at)}
                  </div>
                  <div className="mc-row-meta" style={{ marginTop: 4 }}>
                    Her reason: {r.reason || "—"}
                  </div>
                  {r.decided_at && (
                    <div className="mc-row-meta" style={{ marginTop: 4 }}>
                      Decided {fmtDateTime(r.decided_at)}
                      {r.decided_by && <> by {r.decided_by.name}</>}
                      {r.decision_note && <> · Note: {r.decision_note}</>}
                    </div>
                  )}
                  {r.summary && summaryLines(r.summary).length > 0 && (
                    <div className="mc-row-meta" style={{ marginTop: 4 }}>
                      {summaryLines(r.summary).join(" · ")}
                    </div>
                  )}
                </div>
                {r.status === "pending" && (
                  <div
                    className="mc-row-actions"
                    style={{ display: "flex", gap: 8 }}
                  >
                    <button
                      type="button"
                      className="mc-btn-ghost mc-btn-danger"
                      onClick={() =>
                        setDialog({ row: r, decision: "complete" })
                      }
                    >
                      Complete
                    </button>
                    <button
                      type="button"
                      className="mc-btn-ghost"
                      onClick={() => setDialog({ row: r, decision: "reject" })}
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
      {data && (
        <Pager
          page={data.page}
          totalPages={data.total_pages}
          count={data.count}
          onPage={setPage}
          busy={isPlaceholderData}
        />
      )}

      {dialog && (
        <DecisionModal
          open
          onClose={() => setDialog(null)}
          title={
            dialog.decision === "complete"
              ? `Close ${dialog.row.account.name || dialog.row.account.email}'s account`
              : `Keep ${dialog.row.account.name || dialog.row.account.email}'s account open`
          }
          subtitle={
            dialog.decision === "complete"
              ? "Her sign-in is removed now and cannot be restored. Her name, phone and address on the account are cleared. Any medical record is kept unchanged."
              : "The account stays open. She reads your reason in the app."
          }
          fieldLabel={dialog.decision === "complete" ? "Note" : "Reason"}
          hint={
            dialog.decision === "complete"
              ? "Optional. Kept with the decision."
              : "Required. She will read this."
          }
          required={dialog.decision === "reject"}
          confirmLabel={
            dialog.decision === "complete" ? "Close account" : "Reject request"
          }
          danger={dialog.decision === "complete"}
          onConfirm={async (text) => {
            await decide.mutateAsync({
              id: dialog.row.id,
              decision: dialog.decision,
              text,
            });
            show(
              dialog.decision === "complete"
                ? "Account closed. The medical record was kept."
                : "Request rejected. The account stays open."
            );
          }}
        />
      )}
    </>
  );
}
