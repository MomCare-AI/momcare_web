"use client";

import { usePageGone } from "@/features/platform-admin/hooks/usePageGone";
import { useState } from "react";
import Link from "next/link";
import { FolderLock, LogOut, Power } from "lucide-react";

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
import {
  Decided,
  RequestItem,
  RequestList,
  RequestTrend,
} from "@/features/platform-admin/components/RequestItem";
import {
  LoadError,
  NoteCard,
  Nothing,
  OrgDot,
  Panel,
  Row,
  RowsWait,
  Segments,
  Stack,
} from "@/features/platform-admin/ui/parts";
import { PageHeader } from "@/shared/ui/PageHeader";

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

  const { data, isPending, isError, error, isPlaceholderData, refetch } =
    useDeactivationRequests(status, page);
  usePageGone(error, page, setPage);

  return (
    <>
      <PageHeader title="Deactivation requests" />
      <DecisionNotice message={notice} onClose={clear} />

      <Row split="side">
        <Panel
          title="Requests"
          count={data?.count}
          flush
          tools={
            <Segments
              label="Status"
              options={FILTERS}
              value={status}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
            />
          }
        >
          {isPending ? (
            <RowsWait count={3} />
          ) : isError ? (
            <LoadError
              title="Could not load the requests"
              message={error?.message}
              onRetry={() => void refetch()}
            />
          ) : data.results.length === 0 ? (
            <Nothing
              Icon={Power}
              title="No requests here"
              text="When a hospital asks to be deactivated, it will be listed here."
            />
          ) : (
            <RequestList label="Deactivation requests" busy={isPlaceholderData}>
              {data.results.map((r) => (
                <RequestItem
                  key={r.id}
                  picture={<OrgDot type="hospital" />}
                  name={
                    <Link
                      href={`/platform/applications/hospital/${r.organization.id}`}
                    >
                      {r.organization.name}
                    </Link>
                  }
                  badges={
                    <>
                      <span className={BADGE[r.status]}>
                        {r.status_display}
                      </span>
                      {!r.organization.is_active && (
                        <span className="mc-badge mc-badge-neutral">
                          Deactivated
                        </span>
                      )}
                    </>
                  }
                  sub={
                    r.requested_by
                      ? `Asked by ${r.requested_by.name || r.requested_by.email}`
                      : undefined
                  }
                  asked={fmtDateTime(r.created_at)}
                  reason={<>Reason: {r.reason || "—"}</>}
                  actions={
                    r.status === "pending" ? (
                      <>
                        <button
                          type="button"
                          className="mc-btn-dark"
                          onClick={() =>
                            setDialog({ row: r, decision: "approve" })
                          }
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="mc-btn-ghost"
                          onClick={() =>
                            setDialog({ row: r, decision: "dismiss" })
                          }
                        >
                          Dismiss
                        </button>
                      </>
                    ) : undefined
                  }
                >
                  {r.reviewed_at && (
                    <Decided
                      at={r.reviewed_at}
                      by={r.reviewed_by?.name || r.reviewed_by?.email}
                      note={r.review_note}
                    />
                  )}
                </RequestItem>
              ))}
            </RequestList>
          )}
        </Panel>

        <Stack>
          {data && data.results.length > 0 && (
            <RequestTrend
              rows={data.results.map((r) => ({ ...r, decided: r.reviewed_at }))}
              total={data.count}
              noun={data.count === 1 ? "request" : "requests"}
            />
          )}
          <NoteCard
            title="What approving does"
            items={[
              { Icon: Power, text: "The hospital is switched off at once." },
              {
                Icon: LogOut,
                text: "Everyone there is signed out and cannot sign in.",
              },
              { Icon: FolderLock, text: "Its records are kept." },
            ]}
          />
        </Stack>
      </Row>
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
