"use client";

import { useState } from "react";
import Link from "next/link";

import { PlatformApiError } from "@/features/platform-admin/api";
import { DecisionModal } from "@/features/platform-admin/components/DecisionModal";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { fmtDateTime } from "@/features/platform-admin/components/format";
import {
  useDeskActions,
  useDeskTicket,
} from "@/features/platform-admin/desk/hooks";
import type {
  DeskMessage,
  TicketStatus,
} from "@/features/platform-admin/desk/types";
import {
  PRIORITY_BADGE,
  PRIORITY_LABEL,
  STATUS_BADGE,
  STATUS_CHOICES,
  roleWords,
} from "@/features/platform-admin/desk/words";
import { useAccounts } from "@/features/platform-admin/hooks/usePlatformAdmin";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Modal } from "@/shared/ui/Modal";
import { Pair } from "@/shared/ui/Pair";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

function StatusModal({
  current,
  onClose,
  onSave,
}: {
  current: TicketStatus;
  onClose: () => void;
  onSave: (status: TicketStatus, note: string) => Promise<unknown>;
}) {
  const [status, setStatus] = useState<TicketStatus>(current);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await onSave(status, note);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not change the status.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Change the status"
      subtitle="Resolved or closed tells the requester in the app."
    >
      <label className="mc-label" htmlFor="st-status">
        Status
      </label>
      <select
        id="st-status"
        className="mc-input"
        value={status}
        onChange={(e) => setStatus(e.target.value as TicketStatus)}
      >
        {STATUS_CHOICES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      {status === "closed" && (
        <span className="mc-hint">
          A closed request stays closed. The requester has to open a new one.
        </span>
      )}
      <label
        className="mc-label"
        htmlFor="st-note"
        style={{ display: "block", marginTop: 14 }}
      >
        Note
      </label>
      <textarea
        id="st-note"
        className="mc-input"
        rows={3}
        maxLength={500}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <span className="mc-hint">Optional. Kept in the activity log.</span>
      {error && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {error}
        </div>
      )}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          marginTop: 18,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={busy || status === current}
          onClick={submit}
        >
          {busy ? "Saving…" : "Save status"}
        </button>
      </div>
    </Modal>
  );
}

function Message({
  m,
  onRedact,
}: {
  m: DeskMessage;
  onRedact: (m: DeskMessage) => void;
}) {
  return (
    <div
      className="mc-row"
      style={
        m.is_internal
          ? { background: "var(--c-teal-wash)", borderRadius: 10 }
          : undefined
      }
    >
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
          {m.author.name}
          {m.is_internal ? (
            <span className="mc-badge mc-badge-info">
              Internal note: only platform admins read this
            </span>
          ) : m.from_platform ? (
            <span className="mc-badge mc-badge-stable">MomCare</span>
          ) : (
            <span className="mc-badge mc-badge-neutral">Requester</span>
          )}
        </div>
        <div className="mc-row-meta">{fmtDateTime(m.created_at)}</div>
        {m.redacted ? (
          <p style={{ margin: "8px 0 0", fontSize: 13.5, fontStyle: "italic" }}>
            Text removed
            {m.redacted_by && <> by {m.redacted_by.name}</>}
            {m.redacted_at && <> on {fmtDateTime(m.redacted_at)}</>}
            {m.redaction_reason && <>: {m.redaction_reason}</>}
          </p>
        ) : (
          <p
            style={{
              margin: "8px 0 0",
              fontSize: 14,
              lineHeight: 1.55,
              whiteSpace: "pre-wrap",
            }}
          >
            {m.body}
          </p>
        )}
      </div>
      {!m.redacted && (
        <button
          type="button"
          className="mc-btn-ghost mc-btn-danger"
          aria-label={`Remove the text of ${m.author.name}'s message of ${fmtDateTime(m.created_at)}`}
          onClick={() => onRedact(m)}
        >
          Remove text
        </button>
      )}
    </div>
  );
}

/** One support request: who asked, the conversation, and the platform admin's controls. */
export function DeskTicketDetail({ id }: { id: string }) {
  const { data: t, isPending, isError, error } = useDeskTicket(id);
  const actions = useDeskActions(id);
  const admins = useAccounts({
    search: "",
    role: "platform_admin",
    is_active: "true",
    page: 1,
  });
  const { notice, show, clear } = useDecisionNotice();
  const [mode, setMode] = useState<"reply" | "note">("reply");
  const [text, setText] = useState("");
  const [after, setAfter] = useState<"" | TicketStatus>("");
  const [problem, setProblem] = useState<string | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [redacting, setRedacting] = useState<
    { kind: "subject" } | { kind: "message"; message: DeskMessage } | null
  >(null);

  if (isPending) {
    return (
      <div className="mc-rows">
        <RowSkeleton count={4} variant="plain" />
      </div>
    );
  }
  if (isError || !t) {
    const notFound = error instanceof PlatformApiError && error.status === 404;
    return (
      <>
        <Link href="/platform/support" className="mc-link">
          All requests
        </Link>
        <EmptyState
          title={notFound ? "Request not found" : "Could not load this request"}
          text={
            notFound
              ? "It may have been removed."
              : (error?.message ?? "Try again in a moment.")
          }
        />
      </>
    );
  }

  const closed = t.status === "closed";
  const sending = actions.reply.isPending || actions.note.isPending;

  const send = async () => {
    setProblem(null);
    try {
      if (mode === "note") {
        await actions.note.mutateAsync(text);
        show("Note added. Nobody was told.");
      } else {
        await actions.reply.mutateAsync({
          body: text,
          status: after || undefined,
        });
        show(`Reply sent. ${t.requester.name} was told.`);
      }
      setText("");
      setAfter("");
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Could not send that.");
    }
  };

  const assign = async (value: string) => {
    setProblem(null);
    try {
      const out = await actions.assign.mutateAsync(value || null);
      show(
        out.assigned_to
          ? `Assigned to ${out.assigned_to.name}.`
          : "No longer assigned."
      );
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Could not assign it.");
    }
  };

  return (
    <>
      <Link href="/platform/support" className="mc-link">
        All requests
      </Link>
      <div style={{ margin: "10px 0 14px" }}>
        <h1 className="mc-h1" style={{ marginBottom: 6 }}>
          {t.subject_redacted ? "Subject removed" : t.subject}
        </h1>
        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <span className="mc-hint" style={{ margin: 0 }}>
            {t.reference}
          </span>
          <span className={STATUS_BADGE[t.status]}>{t.status_display}</span>
          <span className={PRIORITY_BADGE[t.priority]}>
            {PRIORITY_LABEL[t.priority]}
          </span>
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
          <div className="mc-pairs">
            <Pair
              label={t.tenant.kind === "ngo" ? "NGO" : "Hospital"}
              value={t.tenant.name}
            />
            <Pair
              label="Asked by"
              value={`${t.requester.name} (${roleWords(t.requester.role)})`}
            />
            <Pair label="E-mail" value={t.requester.email} />
            <Pair label="Topic" value={t.category_display} />
            <Pair label="Opened" value={fmtDateTime(t.created_at)} />
            <Pair
              label="Last activity"
              value={fmtDateTime(t.last_message_at)}
            />
            {t.resolved_at && (
              <Pair label="Resolved" value={fmtDateTime(t.resolved_at)} />
            )}
            {t.closed_at && (
              <Pair label="Closed" value={fmtDateTime(t.closed_at)} />
            )}
          </div>
          <div
            style={{
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
              alignItems: "flex-end",
              marginTop: 16,
            }}
          >
            <div>
              <label className="mc-label" htmlFor="ticket-assignee">
                Assigned to
              </label>
              <select
                id="ticket-assignee"
                className="mc-input"
                value={t.assigned_to?.id ?? ""}
                disabled={actions.assign.isPending}
                onChange={(e) => void assign(e.target.value)}
              >
                <option value="">Unassigned</option>
                {(admins.data?.results ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.full_name || a.email}
                  </option>
                ))}
              </select>
              <span className="mc-hint">
                The requester only sees that it is assigned.
              </span>
            </div>
            <button
              type="button"
              className="mc-btn-ghost"
              disabled={closed}
              title={closed ? "A closed request stays closed" : undefined}
              onClick={() => setStatusOpen(true)}
            >
              Change status
            </button>
            {!t.subject_redacted && (
              <button
                type="button"
                className="mc-btn-ghost mc-btn-danger"
                onClick={() => setRedacting({ kind: "subject" })}
              >
                Remove subject
              </button>
            )}
          </div>
        </CardBody>
      </Card>

      <Card style={{ marginBottom: 18 }}>
        <CardHeader>
          <h2 className="mc-card-title">Conversation</h2>
        </CardHeader>
        <div className="mc-rows">
          {(t.messages ?? []).map((m) => (
            <Message
              key={m.id}
              m={m}
              onRedact={(message) => setRedacting({ kind: "message", message })}
            />
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="mc-card-title">Answer</h2>
        </CardHeader>
        <CardBody>
          {closed ? (
            <p style={{ margin: 0, fontSize: 14 }}>
              This request is closed and cannot be answered. The requester can
              open a new one.
            </p>
          ) : (
            <>
              <div
                role="radiogroup"
                aria-label="What to send"
                style={{ display: "flex", gap: 18, marginBottom: 12 }}
              >
                <label className="mc-check">
                  <input
                    type="radio"
                    name="mode"
                    checked={mode === "reply"}
                    onChange={() => setMode("reply")}
                  />
                  Reply to {t.requester.name}
                </label>
                <label className="mc-check">
                  <input
                    type="radio"
                    name="mode"
                    checked={mode === "note"}
                    onChange={() => setMode("note")}
                  />
                  Internal note
                </label>
              </div>
              <label className="mc-label" htmlFor="ticket-text">
                {mode === "reply" ? "Your reply" : "Your note"}
              </label>
              <textarea
                id="ticket-text"
                className="mc-input"
                rows={5}
                maxLength={5000}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <span className="mc-hint">
                {mode === "reply"
                  ? "They are told in the app and by e-mail. The e-mail names only the reference and subject, never your reply. Do not write patient details."
                  : "Only platform admins read this. Nobody is told and the status does not change."}
              </span>
              {mode === "reply" && (
                <div style={{ marginTop: 12 }}>
                  <label className="mc-label" htmlFor="ticket-after">
                    After sending
                  </label>
                  <select
                    id="ticket-after"
                    className="mc-input"
                    style={{ maxWidth: 320 }}
                    value={after}
                    onChange={(e) =>
                      setAfter(e.target.value as "" | TicketStatus)
                    }
                  >
                    <option value="">Wait for the requester</option>
                    <option value="resolved">Mark as resolved</option>
                    <option value="open">Keep open</option>
                  </select>
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  marginTop: 14,
                }}
              >
                <button
                  type="button"
                  className="mc-btn"
                  disabled={sending || !text.trim()}
                  onClick={() => void send()}
                >
                  {sending
                    ? "Sending…"
                    : mode === "reply"
                      ? "Send reply"
                      : "Add note"}
                </button>
              </div>
            </>
          )}
        </CardBody>
      </Card>

      {statusOpen && (
        <StatusModal
          current={t.status}
          onClose={() => setStatusOpen(false)}
          onSave={async (status, note) => {
            await actions.setStatus.mutateAsync({ status, note });
            show("Status changed.");
          }}
        />
      )}
      {redacting && (
        <DecisionModal
          open
          onClose={() => setRedacting(null)}
          title={
            redacting.kind === "subject"
              ? "Remove the subject"
              : "Remove this message's text"
          }
          subtitle="It cannot be undone. The row stays, and who removed it and why are kept."
          fieldLabel="Reason"
          hint="Required. For example: it named a patient."
          required
          confirmLabel="Remove"
          danger
          onConfirm={async (reason) => {
            await actions.redact.mutateAsync({
              reason,
              messageId:
                redacting.kind === "message" ? redacting.message.id : undefined,
            });
            show(
              redacting.kind === "subject"
                ? "Subject removed."
                : "Message text removed."
            );
          }}
        />
      )}
    </>
  );
}
