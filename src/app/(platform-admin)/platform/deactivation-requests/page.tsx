"use client";

import { usePageGone } from "@/features/platform-admin/hooks/usePageGone";
import { useState } from "react";
import Link from "next/link";

import { DecisionModal } from "@/features/platform-admin/components/DecisionModal";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { Pager } from "@/features/platform-admin/components/Pager";
import { fmtDateTime } from "@/features/platform-admin/components/format";
import {
  useDeactivationRequests,
  useDecideDeactivation,
} from "@/features/platform-admin/hooks/usePlatformAdmin";
import type { DeactivationRequest } from "@/features/platform-admin/types";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { TagChip } from "@/shared/ui/TagChip";

type StatusFilter = "" | "pending" | "approved" | "dismissed";

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "pending", label: "Waiting" },
  { value: "approved", label: "Approved" },
  { value: "dismissed", label: "Dismissed" },
  { value: "", label: "All" },
];

const BADGE: Record<DeactivationRequest["status"], string> = {
  pending: "mc-badge mc-badge-medium",
  approved: "mc-badge mc-badge-neutral",
  dismissed: "mc-badge mc-badge-stable",
};

export default function DeactivationRequestsPage() {
  const [status, setStatus] = useState<StatusFilter>("pending");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<{
    row: DeactivationRequest;
    decision: "approve" | "dismiss";
  } | null>(null);
  const { notice, show, clear } = useDecisionNotice();
  const decide = useDecideDeactivation();

  const { data, isPending, isError, error, isPlaceholderData } =
    useDeactivationRequests(status, page);
  usePageGone(error, page, setPage);

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Deactivation requests</h1>
          <p className="mc-sub">
            Hospitals that have asked to close. Approving one switches the
            hospital off at once: nobody there can sign in. Their records are
            kept.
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
              text="When a hospital asks to be deactivated, it will be listed here."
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
                    <Link
                      href={`/platform/applications/hospital/${r.organization.id}`}
                      className="mc-link"
                    >
                      {r.organization.name}
                    </Link>
                    <span className={BADGE[r.status]}>{r.status_display}</span>
                    {!r.organization.is_active && (
                      <span className="mc-badge mc-badge-neutral">
                        Deactivated
                      </span>
                    )}
                  </div>
                  <div className="mc-row-meta">
                    Asked {fmtDateTime(r.created_at)}
                    {r.requested_by && (
                      <> by {r.requested_by.name || r.requested_by.email}</>
                    )}
                  </div>
                  <div className="mc-row-meta" style={{ marginTop: 4 }}>
                    Reason: {r.reason || "—"}
                  </div>
                  {r.reviewed_at && (
                    <div className="mc-row-meta" style={{ marginTop: 4 }}>
                      Decided {fmtDateTime(r.reviewed_at)}
                      {r.reviewed_by && (
                        <> by {r.reviewed_by.name || r.reviewed_by.email}</>
                      )}
                      {r.review_note && <> · Note: {r.review_note}</>}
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
                      onClick={() => setDialog({ row: r, decision: "approve" })}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="mc-btn-ghost"
                      onClick={() => setDialog({ row: r, decision: "dismiss" })}
                    >
                      Dismiss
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
            dialog.decision === "approve"
              ? `Deactivate ${dialog.row.organization.name}`
              : `Dismiss the request from ${dialog.row.organization.name}`
          }
          subtitle={
            dialog.decision === "approve"
              ? "Everyone at the hospital is signed out now and cannot sign in. Records are kept."
              : "The hospital stays active."
          }
          fieldLabel="Note"
          hint="Optional. Kept with the decision."
          required={false}
          confirmLabel={
            dialog.decision === "approve"
              ? "Deactivate hospital"
              : "Dismiss request"
          }
          danger={dialog.decision === "approve"}
          onConfirm={async (note) => {
            await decide.mutateAsync({
              id: dialog.row.id,
              decision: dialog.decision,
              note,
            });
            show(
              dialog.decision === "approve"
                ? `${dialog.row.organization.name} deactivated.`
                : "Request dismissed."
            );
          }}
        />
      )}
    </>
  );
}
