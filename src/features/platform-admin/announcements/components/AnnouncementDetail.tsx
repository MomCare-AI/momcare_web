"use client";

import { useState } from "react";
import {
  CircleAlert,
  Info,
  Megaphone,
  Pencil,
  Send,
  TriangleAlert,
  Undo2,
  Wrench,
} from "lucide-react";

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
import { BackTo } from "@/features/platform-admin/components/BackTo";
import { DecisionModal } from "@/features/platform-admin/components/DecisionModal";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { fmtDateTime } from "@/features/platform-admin/components/format";
import {
  Facts,
  LoadError,
  Nothing,
  Panel,
  Row,
} from "@/features/platform-admin/ui/parts";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { Loader } from "@/shared/ui/Loader";

import { AnnouncementForm } from "./AnnouncementForm";
import s from "./announcement.module.css";

const ICON = { info: Info, warning: TriangleAlert, maintenance: Wrench };

/** One announcement: what it says, who it reaches, and the step it is at. */
export function AnnouncementDetail({ id }: { id: string }) {
  const { data: a, isPending, isError, error, refetch } = useAnnouncement(id);
  const actions = useAnnouncementAction(id);
  const { notice, show, clear } = useDecisionNotice();
  const [editing, setEditing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const back = (
    <BackTo label="All announcements" href="/platform/announcements" />
  );

  if (isPending) {
    return (
      <>
        {back}
        <Panel>
          <Loader label="Opening the announcement" />
        </Panel>
      </>
    );
  }
  if (isError || !a) {
    const notFound = error instanceof PlatformApiError && error.status === 404;
    return (
      <>
        {back}
        <Panel>
          {notFound ? (
            <Nothing
              Icon={Megaphone}
              title="Announcement not found"
              text="It may have been removed."
            />
          ) : (
            <LoadError
              title="Could not load this announcement"
              message={error?.message}
              onRetry={() => void refetch()}
            />
          )}
        </Panel>
      </>
    );
  }

  const Icon = ICON[a.severity];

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
      {back}
      <DecisionNotice message={notice} onClose={clear} />
      {problem && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginBottom: 16 }}
        >
          <CircleAlert size={18} strokeWidth={1.9} aria-hidden />
          {problem}
        </div>
      )}

      <section
        className={`mc-tone-soft ${s.notice}`}
        aria-label="The announcement"
      >
        <div className={s.top}>
          <span className="mc-dot" data-tone="ink">
            <Icon size={26} strokeWidth={1.9} aria-hidden />
          </span>
          <span className={s.badges}>
            <span className={STATUS_BADGE[a.status]}>{a.status_display}</span>
            <span className={SEVERITY_BADGE[a.severity]}>
              {severityWords(a.severity)}
            </span>
          </span>
        </div>
        <h1 className={s.title}>{a.title}</h1>
        <p className={s.body}>{a.body}</p>
        {a.status !== "withdrawn" && (
          <div className={s.actions}>
            {a.status === "draft" && (
              <>
                <button
                  type="button"
                  className="mc-btn"
                  onClick={() => setPublishing(true)}
                >
                  <Send size={16} strokeWidth={2} aria-hidden />
                  Publish
                </button>
                <button
                  type="button"
                  className="mc-btn-ghost"
                  onClick={() => setEditing(true)}
                >
                  <Pencil size={16} strokeWidth={2} aria-hidden />
                  Edit
                </button>
              </>
            )}
            {a.status === "published" && (
              <button
                type="button"
                className="mc-btn-ghost mc-btn-danger"
                onClick={() => setWithdrawing(true)}
              >
                <Undo2 size={16} strokeWidth={2} aria-hidden />
                Withdraw
              </button>
            )}
          </div>
        )}
      </section>

      <Row split="even">
        <Panel title="Who and when">
          <Facts
            columns={2}
            items={[
              { label: "Who sees it", value: audienceWords(a) },
              {
                label: "Starts",
                value: a.starts_at
                  ? fmtDateTime(a.starts_at)
                  : "When it is published",
              },
              {
                label: "Ends",
                value: a.ends_at
                  ? fmtDateTime(a.ends_at)
                  : "Until it is withdrawn",
              },
              ...(a.dismissed_count !== undefined && a.status !== "draft"
                ? [
                    {
                      label: "Closed by",
                      value: `${a.dismissed_count} ${a.dismissed_count === 1 ? "person" : "people"}`,
                    },
                  ]
                : []),
            ]}
          />
        </Panel>
        <Panel title="History">
          <Facts
            columns={2}
            items={[
              {
                label: "Written",
                value: `${fmtDateTime(a.created_at)}${a.created_by ? ` by ${a.created_by.name}` : ""}`,
              },
              ...(a.published_at
                ? [
                    {
                      label: "Published",
                      value: `${fmtDateTime(a.published_at)}${a.published_by ? ` by ${a.published_by.name}` : ""}`,
                    },
                  ]
                : []),
              ...(a.withdrawn_at
                ? [
                    {
                      label: "Withdrawn",
                      value: `${fmtDateTime(a.withdrawn_at)}${a.withdrawn_by ? ` by ${a.withdrawn_by.name}` : ""}`,
                    },
                  ]
                : []),
              ...(a.withdraw_reason
                ? [
                    {
                      label: "Why it was withdrawn",
                      value: a.withdraw_reason,
                    },
                  ]
                : []),
            ]}
          />
        </Panel>
      </Row>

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
