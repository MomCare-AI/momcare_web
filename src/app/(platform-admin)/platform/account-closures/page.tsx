"use client";

import { usePageGone } from "@/features/platform-admin/hooks/usePageGone";
import { useState } from "react";
import { FileHeart, Hospital, KeyRound, UserMinus } from "lucide-react";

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
  Panel,
  Row,
  RowsWait,
  Segments,
  Stack,
} from "@/features/platform-admin/ui/parts";
import { Face } from "@/shared/faces/Face";
import { PageHeader } from "@/shared/ui/PageHeader";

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
  const { data, isPending, isError, error, isPlaceholderData, refetch } =
    useClosures(status, page);
  usePageGone(error, page, setPage);

  return (
    <>
      <PageHeader title="Account closures" />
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
              Icon={UserMinus}
              title="No requests here"
              text="Requests from women with no hospital will be listed here."
            />
          ) : (
            <RequestList label="Closure requests" busy={isPlaceholderData}>
              {data.results.map((r) => (
                <RequestItem
                  key={r.id}
                  picture={<Face id={r.account.id} size={46} />}
                  name={r.account.name || r.account.email}
                  badges={
                    <span className={BADGE[r.status]}>{LABEL[r.status]}</span>
                  }
                  sub={
                    <>
                      {r.account.email}
                      {r.account.phone && <> · {r.account.phone}</>}
                    </>
                  }
                  asked={<>Asked {fmtDateTime(r.created_at)}</>}
                  reason={<>Her reason: {r.reason || "—"}</>}
                  actions={
                    r.status === "pending" ? (
                      <>
                        <button
                          type="button"
                          className="mc-btn-dark"
                          onClick={() =>
                            setDialog({ row: r, decision: "complete" })
                          }
                        >
                          Complete
                        </button>
                        <button
                          type="button"
                          className="mc-btn-ghost"
                          onClick={() =>
                            setDialog({ row: r, decision: "reject" })
                          }
                        >
                          Reject
                        </button>
                      </>
                    ) : undefined
                  }
                >
                  {(r.decided_at ||
                    summaryLines(r.summary ?? {}).length > 0) && (
                    <Decided
                      at={r.decided_at}
                      by={r.decided_by?.name}
                      note={r.decision_note}
                      extra={r.summary ? summaryLines(r.summary) : undefined}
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
              rows={data.results.map((r) => ({ ...r, decided: r.decided_at }))}
              total={data.count}
              noun={data.count === 1 ? "request" : "requests"}
            />
          )}
          <NoteCard
            title="Who is listed here"
            items={[
              {
                Icon: Hospital,
                text: "Women who used the app but never joined a hospital. A hospital decides for its own patients.",
              },
              {
                Icon: KeyRound,
                text: "Completing a request removes her sign-in for good.",
              },
              {
                Icon: FileHeart,
                text: "Any medical record is kept unchanged.",
              },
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
