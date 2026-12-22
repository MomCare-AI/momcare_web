"use client";

import { Fragment, useState } from "react";
import {
  CircleAlert,
  Headset,
  Lock,
  MessageCircle,
  SendHorizontal,
  StickyNote,
  Trash2,
} from "lucide-react";

import { PlatformApiError } from "@/features/platform-admin/api";
import { BackTo } from "@/features/platform-admin/components/BackTo";
import { DecisionModal } from "@/features/platform-admin/components/DecisionModal";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import {
  fmtDate,
  fmtDateTime,
} from "@/features/platform-admin/components/format";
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
  STATUS_LABEL,
  roleWords,
} from "@/features/platform-admin/desk/words";
import { useAccounts } from "@/features/platform-admin/hooks/usePlatformAdmin";
import {
  Facts,
  LoadError,
  Nothing,
  OrgDot,
  Panel,
  Row,
  Stack,
  Who,
} from "@/features/platform-admin/ui/parts";
import { Face } from "@/shared/faces/Face";
import { Loader } from "@/shared/ui/Loader";
import { Modal } from "@/shared/ui/Modal";
import { SelectField } from "@/shared/ui/SelectField";

import s from "./thread.module.css";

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
      <SelectField
        id="st-status"
        className="mc-input"
        value={status}
        onChange={(e) => setStatus(e.target.value as TicketStatus)}
      >
        {STATUS_CHOICES.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </SelectField>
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
      <div className="mc-modal-actions" style={{ marginTop: 20 }}>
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

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

/** Theirs on the left, ours on the right, a note only we read in the middle. */
function Message({
  m,
  onRedact,
}: {
  m: DeskMessage;
  onRedact: (m: DeskMessage) => void;
}) {
  const side = m.is_internal ? "note" : m.from_platform ? "us" : "them";
  const text = m.redacted ? (
    <p className={s.text} data-gone="true">
      Text removed
      {m.redacted_by && <> by {m.redacted_by.name}</>}
      {m.redacted_at && <> on {fmtDateTime(m.redacted_at)}</>}
      {m.redaction_reason && <>: {m.redaction_reason}</>}
    </p>
  ) : (
    <p className={s.text}>{m.body}</p>
  );
  const by = (
    <p className={s.by}>
      {m.is_internal && <Lock size={14} strokeWidth={2} aria-hidden />}
      <b>{m.author.name}</b>
      {m.is_internal ? (
        <span>Internal note: only platform admins read this</span>
      ) : (
        <span>{m.from_platform ? "MomCare" : "Requester"}</span>
      )}
      <time dateTime={m.created_at}>{time(m.created_at)}</time>
    </p>
  );
  const remove = !m.redacted && (
    <button
      type="button"
      className={s.remove}
      title="Remove text"
      aria-label={`Remove the text of ${m.author.name}'s message of ${fmtDateTime(m.created_at)}`}
      onClick={() => onRedact(m)}
    >
      <Trash2 size={16} strokeWidth={1.9} aria-hidden />
    </button>
  );

  return (
    <li className={s.message} data-side={side}>
      {side === "them" && <Face kind="staff" id={m.author.id} size={38} />}
      {side === "us" && (
        <span className="mc-dot" data-tone="ink">
          <Headset size={18} strokeWidth={2} aria-hidden />
        </span>
      )}
      <div className={s.body}>
        {m.is_internal ? (
          <div className={s.bubble}>
            <div className={s.noteText}>
              {by}
              {text}
            </div>
            {remove}
          </div>
        ) : (
          <>
            {by}
            <div className={s.bubble}>
              {text}
              {remove}
            </div>
          </>
        )}
      </div>
    </li>
  );
}

/** One support request: who asked, the conversation, and the platform admin's controls. */
export function DeskTicketDetail({ id }: { id: string }) {
  const { data: t, isPending, isError, error, refetch } = useDeskTicket(id);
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

  const back = <BackTo label="All requests" href="/platform/support" />;

  if (isPending) {
    return (
      <>
        {back}
        <Panel>
          <Loader kind="chat" label="Opening the conversation" />
        </Panel>
      </>
    );
  }
  if (isError || !t) {
    const notFound = error instanceof PlatformApiError && error.status === 404;
    return (
      <>
        {back}
        <Panel>
          {notFound ? (
            <Nothing
              Icon={MessageCircle}
              title="Request not found"
              text="It may have been removed."
            />
          ) : (
            <LoadError
              title="Could not load this request"
              message={error?.message}
              onRetry={() => void refetch()}
            />
          )}
        </Panel>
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

  const messages = t.messages ?? [];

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

      <Row split="side">
        <section className={s.chat} aria-label="Conversation">
          <header className={s.head}>
            <Face kind="staff" id={t.requester.id} size={56} />
            <div className={s.headText}>
              <h1 className={s.subject}>
                {t.subject_redacted ? "Subject removed" : t.subject}
              </h1>
              <div className={s.under}>
                <span>{t.reference}</span>
                <span className={STATUS_BADGE[t.status]}>
                  {STATUS_LABEL[t.status] ?? t.status_display}
                </span>
                <span className={PRIORITY_BADGE[t.priority]}>
                  {PRIORITY_LABEL[t.priority]}
                </span>
              </div>
            </div>
          </header>

          <ul className={s.talk}>
            {messages.map((m, i) => {
              const day = fmtDate(m.created_at);
              const before = messages[i - 1];
              return (
                <Fragment key={m.id}>
                  {(!before || fmtDate(before.created_at) !== day) && (
                    <li className={s.day}>{day}</li>
                  )}
                  <Message
                    m={m}
                    onRedact={(message) =>
                      setRedacting({ kind: "message", message })
                    }
                  />
                </Fragment>
              );
            })}
          </ul>

          {closed ? (
            <p className={s.closed}>
              This request is closed and cannot be answered. The requester can
              open a new one.
            </p>
          ) : (
            <div className={s.write} data-mode={mode}>
              <div className={s.writeTop}>
                <div
                  role="radiogroup"
                  aria-label="What to send"
                  className={s.modes}
                >
                  <label>
                    <input
                      type="radio"
                      name="mode"
                      checked={mode === "reply"}
                      onChange={() => setMode("reply")}
                    />
                    Reply to {t.requester.name}
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="mode"
                      checked={mode === "note"}
                      onChange={() => setMode("note")}
                    />
                    <Lock size={14} strokeWidth={2} aria-hidden />
                    Internal note
                  </label>
                </div>
                {mode === "reply" && (
                  <div className={s.after}>
                    <label htmlFor="ticket-after">After sending</label>
                    <SelectField
                      id="ticket-after"
                      className="mc-input"
                      value={after}
                      onChange={(e) =>
                        setAfter(e.target.value as "" | TicketStatus)
                      }
                    >
                      <option value="">Wait for the requester</option>
                      <option value="resolved">Mark as resolved</option>
                      <option value="open">Keep open</option>
                    </SelectField>
                  </div>
                )}
              </div>
              <textarea
                className={s.box}
                aria-label={mode === "reply" ? "Your reply" : "Your note"}
                placeholder={
                  mode === "reply"
                    ? "Write your reply"
                    : "Write a note for the team"
                }
                rows={4}
                maxLength={5000}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <div className={s.writeFoot}>
                <p className={s.tell}>
                  {mode === "reply"
                    ? "They are told in the app and by e-mail. The e-mail names only the reference and subject, never your reply. Do not write patient details."
                    : "Only platform admins read this. Nobody is told and the status does not change."}
                </p>
                <button
                  type="button"
                  className="mc-btn"
                  disabled={sending || !text.trim()}
                  onClick={() => void send()}
                >
                  {mode === "reply" ? (
                    <SendHorizontal size={17} strokeWidth={2} aria-hidden />
                  ) : (
                    <StickyNote size={17} strokeWidth={2} aria-hidden />
                  )}
                  {sending
                    ? "Sending…"
                    : mode === "reply"
                      ? "Send reply"
                      : "Add note"}
                </button>
              </div>
            </div>
          )}
        </section>

        <Stack>
          <Panel title="Who asked">
            <Who
              picture={<OrgDot type={t.tenant.kind} />}
              name={t.tenant.name}
              sub={t.tenant.kind === "ngo" ? "NGO" : "Hospital"}
            />
            <div style={{ height: 18 }} />
            <Facts
              columns={1}
              items={[
                {
                  label: "Asked by",
                  value: `${t.requester.name} (${roleWords(t.requester.role)})`,
                },
                { label: "E-mail", value: t.requester.email },
                { label: "Topic", value: t.category_display },
                { label: "Opened", value: fmtDateTime(t.created_at) },
                {
                  label: "Last activity",
                  value: fmtDateTime(t.last_message_at),
                },
                ...(t.resolved_at
                  ? [{ label: "Resolved", value: fmtDateTime(t.resolved_at) }]
                  : []),
                ...(t.closed_at
                  ? [{ label: "Closed", value: fmtDateTime(t.closed_at) }]
                  : []),
              ]}
            />
          </Panel>
          <Panel title="Manage">
            <div className={s.controls}>
              <div>
                <label className="mc-label" htmlFor="ticket-assignee">
                  Assigned to
                </label>
                <SelectField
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
                </SelectField>
                <span className="mc-hint">
                  The requester only sees that it is assigned.
                </span>
              </div>
              <button
                type="button"
                className="mc-btn-dark"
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
          </Panel>
        </Stack>
      </Row>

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
