"use client";

import { MessagesSquare, Phone } from "lucide-react";
import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { formatZoned } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useMarkHandled, useReply, useThread } from "../hooks";
import type { CareMessage } from "../types";
import {
  DANGER_SIGN_TEXT,
  EXPECTATION_TEXT,
  FEATURE_OFF_TEXT,
  MAX_NOTE,
  MAX_REPLY,
  SELF_HARM_TEXT,
  authorLine,
  dueText,
  handledLine,
  isFeatureOff,
  isNothingOpen,
} from "../words";

const bubbleBase: React.CSSProperties = {
  maxWidth: "min(560px, 85%)",
  padding: "10px 13px",
  borderRadius: 14,
  whiteSpace: "pre-wrap",
  overflowWrap: "anywhere",
  fontSize: 14,
  lineHeight: 1.45,
};

function Bubble({ m, zone }: { m: CareMessage; zone: string | null }) {
  const hers = m.direction === "from_patient";
  const selfHarm = hers && m.urgent_reason === "self_harm";
  const dangerSign = hers && m.urgent && !selfHarm;
  const handled = handledLine(m);
  return (
    <article
      aria-label={hers ? "Her message" : "Care team message"}
      data-urgent={m.urgent || undefined}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: hers ? "flex-start" : "flex-end",
      }}
    >
      {!hers && (
        <div className="mc-meta" style={{ marginBottom: 3 }}>
          {authorLine(m)}
        </div>
      )}
      <div
        style={{
          ...bubbleBase,
          background: hers ? "var(--c-ground)" : "var(--c-teal)",
          color: hers ? "var(--c-ink)" : "#fff",
          border: m.urgent
            ? "2px solid var(--c-critical)"
            : hers
              ? "1px solid var(--c-border)"
              : "1px solid transparent",
          borderTopLeftRadius: hers ? 4 : 14,
          borderTopRightRadius: hers ? 14 : 4,
        }}
      >
        {m.text}
      </div>
      {selfHarm && (
        <p
          className="mc-alert mc-alert-error"
          style={{ marginTop: 6, marginBottom: 0 }}
        >
          {SELF_HARM_TEXT}
        </p>
      )}
      {dangerSign && (
        <div style={{ marginTop: 6, maxWidth: "min(560px, 85%)" }}>
          {m.danger_signs.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              {m.danger_signs.map((s) => (
                <span key={s.code} className="mc-badge mc-badge-high">
                  {s.label}
                </span>
              ))}
            </div>
          )}
          <p className="mc-hint" style={{ marginTop: 4 }}>
            {DANGER_SIGN_TEXT}
          </p>
        </div>
      )}
      <div className="mc-meta tabular-nums" style={{ marginTop: 3 }}>
        {formatZoned(m.created_at, zone)}
        {hers && m.is_open && m.overdue ? " · past the 24-hour target" : ""}
        {!hers && m.read_by_patient_at ? " · read by her" : ""}
      </div>
      {handled && <div className="mc-meta">{handled}</div>}
    </article>
  );
}

function ReplyBox({ patientId }: { patientId: string }) {
  const [text, setText] = useState("");
  const reply = useReply(patientId);
  const ready = text.trim().length > 0 && text.length <= MAX_REPLY;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready || reply.isPending) return;
        reply.mutate(text.trim(), { onSuccess: () => setText("") });
      }}
    >
      <label className="mc-label" htmlFor={`reply-${patientId}`}>
        Reply to her
      </label>
      <textarea
        id={`reply-${patientId}`}
        className="mc-input"
        rows={3}
        maxLength={MAX_REPLY}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          marginTop: 6,
        }}
      >
        <span className="mc-meta tabular-nums" aria-live="polite">
          {text.length}/{MAX_REPLY}
        </span>
        <button
          type="submit"
          className="mc-btn mc-btn-sm"
          disabled={!ready || reply.isPending}
        >
          {reply.isPending ? "Sending…" : "Send"}
        </button>
      </div>
      {reply.isError && (
        <p className="mc-alert mc-alert-error" role="alert">
          {refusalMessages(reply.error, "Could not send the reply.").join(" ")}
        </p>
      )}
    </form>
  );
}

function HandledControl({
  patientId,
  onNothingOpen,
}: {
  patientId: string;
  onNothingOpen: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const mark = useMarkHandled(patientId);

  if (!open)
    return (
      <button
        type="button"
        className="mc-btn-ghost mc-btn-sm"
        onClick={() => setOpen(true)}
      >
        Mark handled without reply
      </button>
    );

  return (
    <div>
      <label className="mc-label" htmlFor={`handled-note-${patientId}`}>
        Note (optional)
      </label>
      <textarea
        id={`handled-note-${patientId}`}
        className="mc-input"
        rows={2}
        maxLength={MAX_NOTE}
        value={note}
        placeholder="For example: called her, she is fine."
        onChange={(e) => setNote(e.target.value)}
      />
      <div className="mc-meta tabular-nums">
        {note.length}/{MAX_NOTE}
      </div>
      <div className="mc-actions" style={{ marginTop: 6, marginBottom: 0 }}>
        <button
          type="button"
          className="mc-btn mc-btn-sm"
          disabled={mark.isPending}
          onClick={() =>
            mark.mutate(note.trim(), {
              onSuccess: () => {
                setOpen(false);
                setNote("");
              },
              onError: (e) => {
                if (isNothingOpen(e)) {
                  setOpen(false);
                  onNothingOpen();
                }
              },
            })
          }
        >
          {mark.isPending ? "Saving…" : "Mark handled"}
        </button>
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          onClick={() => {
            setOpen(false);
            mark.reset();
          }}
        >
          Cancel
        </button>
      </div>
      {mark.isError && !isNothingOpen(mark.error) && (
        <p className="mc-alert mc-alert-error" role="alert">
          {refusalMessages(mark.error, "Could not mark it handled.").join(" ")}
        </p>
      )}
    </div>
  );
}

/**
 * One mother's conversation with her care team: her messages on the left, the team's on the right, a reply
 * box, and "handled without reply" for an answer given another way (a call). Used on its own page from the
 * inbox and inside her record.
 */
export function MessageThread({
  patientId,
  zone,
  title = "Messages",
}: {
  patientId: string;
  zone: string | null;
  title?: string;
}) {
  const q = useThread(patientId);
  // A 409 nothing_open: someone answered her while this page was open. Said once, then the thread reloads.
  const [nothingOpen, setNothingOpen] = useState(false);

  if (q.isError && isFeatureOff(q.error))
    return <p className="mc-alert mc-alert-notice">{FEATURE_OFF_TEXT}</p>;

  const first = q.data?.pages[0];
  // Her contact phone (a call link) and whether she has the app to read a reply: the thread's own `patient`.
  const phone = first?.patient?.phone ?? null;
  const hasAppAccount = first?.patient?.has_app_account;
  // Newest first from the server; shown oldest at the top like any chat.
  const messages = (q.data?.pages ?? [])
    .flatMap((p) => p.results)
    .slice()
    .reverse();
  const openMine = messages.filter(
    (m) => m.direction === "from_patient" && m.is_open
  );
  const selfHarmOpen = openMine.some((m) => m.urgent_reason === "self_harm");
  const oldestDue = openMine
    .map((m) => m.due_at)
    .filter((d): d is string => Boolean(d))
    .sort()[0];
  const due = dueText(oldestDue);
  const openCount = first?.open_count ?? 0;

  return (
    <Card>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">{title}</h2>
          <p className="mc-card-sub">{EXPECTATION_TEXT}</p>
        </div>
        {phone ? (
          <a className="mc-btn-ghost mc-btn-sm" href={`tel:${phone}`}>
            <Phone size={14} strokeWidth={2} aria-hidden />
            Call {phone}
          </a>
        ) : null}
      </CardHeader>
      <CardBody>
        {q.isPending ? (
          <RowSkeleton count={3} />
        ) : q.isError ? (
          <p className="mc-alert mc-alert-error" role="alert">
            {refusalMessages(q.error, "Could not load the messages.").join(" ")}
          </p>
        ) : (
          <>
            {selfHarmOpen && (
              <p className="mc-alert mc-alert-error" role="alert">
                {SELF_HARM_TEXT}
                {phone ? `: ${phone}` : "."}
              </p>
            )}
            {openCount > 0 && (
              <p className="mc-meta" style={{ marginBottom: 12 }}>
                {openCount} waiting for an answer
                {due && (
                  <>
                    {" · "}
                    <span
                      className={
                        due.overdue
                          ? "mc-badge mc-badge-medium"
                          : "tabular-nums"
                      }
                    >
                      {due.text}
                    </span>
                  </>
                )}
                {" · "}
                {first?.owner
                  ? `Owner: ${first.owner.name} (task)`
                  : "No owner yet"}
              </p>
            )}
            {hasAppAccount === false && (
              <p className="mc-hint" style={{ marginBottom: 12 }}>
                She has no app account, so she cannot read a reply here. Call
                her instead.
              </p>
            )}
            {q.hasNextPage && (
              <div style={{ textAlign: "center", marginBottom: 10 }}>
                <button
                  type="button"
                  className="mc-btn-ghost mc-btn-sm"
                  disabled={q.isFetchingNextPage}
                  onClick={() => void q.fetchNextPage()}
                >
                  {q.isFetchingNextPage ? "Loading…" : "Show earlier messages"}
                </button>
              </div>
            )}
            {messages.length === 0 ? (
              <EmptyState
                icon={
                  <MessagesSquare size={20} strokeWidth={1.9} aria-hidden />
                }
                title="No messages yet"
                text="She has not written to the care team. You can still write to her."
              />
            ) : (
              <div
                role="log"
                aria-label="Conversation"
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                {messages.map((m) => (
                  <Bubble key={m.id} m={m} zone={zone} />
                ))}
              </div>
            )}
            <div
              style={{
                borderTop: "1px solid var(--c-border)",
                marginTop: 16,
                paddingTop: 14,
                display: "grid",
                gap: 12,
              }}
            >
              <ReplyBox patientId={patientId} />
              {nothingOpen && (
                <p className="mc-alert mc-alert-notice" role="status">
                  Nothing is waiting any more: someone has already answered her.
                </p>
              )}
              {openCount > 0 && (
                <HandledControl
                  patientId={patientId}
                  onNothingOpen={() => {
                    setNothingOpen(true);
                    void q.refetch();
                  }}
                />
              )}
            </div>
          </>
        )}
      </CardBody>
    </Card>
  );
}
