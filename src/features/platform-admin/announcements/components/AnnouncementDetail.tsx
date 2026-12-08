"use client";

import { useState } from "react";
import Link from "next/link";

import { PlatformApiError } from "@/features/platform-admin/api";
import {
  useAnnouncement,
  useAnnouncementAction,
} from "@/features/platform-admin/announcements/hooks";
import {
  SEVERITY_BADGE,
  STATUS_BADGE,
  audienceWords,
  severityWords,
} from "@/features/platform-admin/announcements/words";
import { DecisionModal } from "@/features/platform-admin/components/DecisionModal";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { fmtDateTime } from "@/features/platform-admin/components/format";
import { Card, CardBody } from "@/shared/ui/Card";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Pair } from "@/shared/ui/Pair";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { AnnouncementForm } from "./AnnouncementForm";

/** One announcement: what it says, who it reaches, and the step it is at. */
export function AnnouncementDetail({ id }: { id: string }) {
  const { data: a, isPending, isError, error } = useAnnouncement(id);
  const actions = useAnnouncementAction(id);
  const { notice, show, clear } = useDecisionNotice();
  const [editing, setEditing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  if (isPending) {
    return (
      <div className="mc-rows">
        <RowSkeleton count={4} variant="plain" />
      </div>
    );
  }
  if (isError || !a) {
    const notFound = error instanceof PlatformApiError && error.status === 404;
    return (
      <>
        <Link href="/platform/announcements" className="mc-link">
          All announcements
        </Link>
        <EmptyState
          title={
            notFound
              ? "Announcement not found"
              : "Could not load this announcement"
          }
          text={
            notFound
              ? "It may have been removed."
              : (error?.message ?? "Try again in a moment.")
          }
        />
      </>
    );
  }

  const publish = async () => {
    setProblem(null);
    try {
      await actions.publish.mutateAsync();
      setPublishing(false);
      show("Published. People see it the next time they open the app.");
    } catch (e) {
      setPublishing(false);
      setProblem(e instanceof Error ? e.message : "Could not publish it.");
    }
  };

  return (
    <>
      <Link href="/platform/announcements" className="mc-link">
        All announcements
      </Link>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
          flexWrap: "wrap",
          margin: "10px 0 14px",
        }}
      >
        <div>
          <h1 className="mc-h1" style={{ marginBottom: 6 }}>
            {a.title}
          </h1>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span className={STATUS_BADGE[a.status]}>{a.status_display}</span>
            <span className={SEVERITY_BADGE[a.severity]}>
              {severityWords(a.severity)}
            </span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {a.status === "draft" && (
            <>
              <button
                type="button"
                className="mc-btn-ghost"
                onClick={() => setEditing(true)}
              >
                Edit
              </button>
              <button
                type="button"
                className="mc-btn"
                onClick={() => setPublishing(true)}
              >
                Publish
              </button>
            </>
          )}
          {a.status === "published" && (
            <button
              type="button"
              className="mc-btn-ghost mc-btn-danger"
              onClick={() => setWithdrawing(true)}
            >
              Withdraw
            </button>
          )}
        </div>
      </div>

      <DecisionNotice message={notice} onClose={clear} />
      {problem && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginBottom: 14 }}
        >
          {problem}
        </div>
      )}

      <Card style={{ marginBottom: 18 }}>
        <CardBody>
          <p
            style={{
              margin: "0 0 16px",
              fontSize: 14.5,
              lineHeight: 1.6,
              whiteSpace: "pre-wrap",
            }}
          >
            {a.body}
          </p>
          <div className="mc-pairs">
            <Pair label="Who sees it" value={audienceWords(a)} />
            <Pair
              label="Starts"
              value={
                a.starts_at ? fmtDateTime(a.starts_at) : "When it is published"
              }
            />
            <Pair
              label="Ends"
              value={
                a.ends_at ? fmtDateTime(a.ends_at) : "Until it is withdrawn"
              }
            />
            <Pair
              label="Written"
              value={`${fmtDateTime(a.created_at)}${a.created_by ? ` by ${a.created_by.name}` : ""}`}
            />
            {a.published_at && (
              <Pair
                label="Published"
                value={`${fmtDateTime(a.published_at)}${a.published_by ? ` by ${a.published_by.name}` : ""}`}
              />
            )}
            {a.withdrawn_at && (
              <Pair
                label="Withdrawn"
                value={`${fmtDateTime(a.withdrawn_at)}${a.withdrawn_by ? ` by ${a.withdrawn_by.name}` : ""}`}
              />
            )}
            {a.withdraw_reason && (
              <Pair label="Why it was withdrawn" value={a.withdraw_reason} />
            )}
            {a.dismissed_count !== undefined && a.status !== "draft" && (
              <Pair
                label="Closed by"
                value={`${a.dismissed_count} ${a.dismissed_count === 1 ? "person" : "people"}`}
              />
            )}
          </div>
        </CardBody>
      </Card>

      {editing && (
        <AnnouncementForm
          announcement={a}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            show("Draft saved.");
          }}
        />
      )}
      <ConfirmDialog
        open={publishing}
        title="Publish this announcement"
        message={`It goes to ${audienceWords(a)}. After it is published it can no longer be edited; you can only withdraw it and write a new one.`}
        confirmLabel="Publish"
        busy={actions.publish.isPending}
        onConfirm={() => void publish()}
        onClose={() => setPublishing(false)}
      />
      {withdrawing && (
        <DecisionModal
          open
          onClose={() => setWithdrawing(false)}
          title="Withdraw this announcement"
          subtitle="It stops showing for everyone at once."
          fieldLabel="Reason"
          hint="Optional. Kept in the activity log."
          required={false}
          confirmLabel="Withdraw"
          danger
          onConfirm={async (reason) => {
            await actions.withdraw.mutateAsync(reason);
            show("Withdrawn. It no longer shows.");
          }}
        />
      )}
    </>
  );
}
