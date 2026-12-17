"use client";

import { useState } from "react";

import { useTicket, useTicketMutations } from "@/features/support/hooks";
import { formatZoned } from "@/shared/lib/zoned";
import { Modal } from "@/shared/ui/Modal";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { BODY_MAX, REMOVED_TEXT, STATUS_BADGE, replyProblem } from "../words";

/** One request: its messages, a reply box and, while it is open, a way to close it. */
export function TicketModal({
  id,
  zone,
  onClose,
}: {
  id: string;
  zone: string | null;
  onClose: () => void;
}) {
  const ticket = useTicket(id);
  const { reply, close } = useTicketMutations();
  const [body, setBody] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const t = ticket.data;
  const closed = t?.status === "closed";

  const send = () => {
    const p = replyProblem(body);
    setProblem(p);
    if (p || !t) return;
    reply.mutate({ id: t.id, body }, { onSuccess: () => setBody("") });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t ? t.subject : "Support request"}
      subtitle={t?.reference}
    >
      {ticket.isPending && <RowSkeleton count={3} />}
      {ticket.isError && (
        <p className="mc-alert mc-alert-error" role="alert">
          {ticket.error instanceof Error
            ? ticket.error.message
            : "Could not load this request."}
        </p>
      )}
      {t && (
        <>
          <div className="mc-meta">
            <span className={`mc-badge ${STATUS_BADGE[t.status]}`}>
              {t.status_display}
            </span>{" "}
            {t.category_display} · {t.priority_display} priority · opened by{" "}
            {t.requester.is_me ? "you" : t.requester.name} on{" "}
            {formatZoned(t.created_at, zone)}
          </div>
          <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
            {t.messages?.map((m) => (
              <article
                key={m.id}
                aria-label={`${m.from_platform ? "MomCare team" : m.author_name} on ${formatZoned(m.created_at, zone)}`}
                className="mc-card"
                style={{
                  padding: "12px 14px",
                  // A message inside the dialog: a hairline, no card shadow.
                  boxShadow: "none",
                  background: m.from_platform
                    ? "var(--c-teal-wash, #eef7f6)"
                    : undefined,
                }}
              >
                <div
                  className="mc-meta"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <strong>
                    {m.from_platform ? "MomCare team" : m.author_name}
                  </strong>
                  <span>{formatZoned(m.created_at, zone)}</span>
                </div>
                <p
                  style={{
                    margin: "6px 0 0",
                    fontSize: 14,
                    lineHeight: 1.55,
                    color: "var(--c-ink)",
                    whiteSpace: "pre-wrap",
                    fontStyle: m.redacted ? "italic" : undefined,
                  }}
                >
                  {m.redacted ? REMOVED_TEXT : m.body}
                </p>
              </article>
            ))}
          </div>

          {closed ? (
            <p className="mc-hint" style={{ marginTop: 14 }}>
              This request is closed. Open a new one if you need more help.
            </p>
          ) : (
            <div style={{ marginTop: 14 }}>
              <label className="mc-label" htmlFor="ticket-reply">
                Add a message
              </label>
              <textarea
                id="ticket-reply"
                className="mc-input"
                rows={4}
                maxLength={BODY_MAX}
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
              <p className="mc-hint">{t.notice}</p>
              {problem && (
                <div className="mc-alert mc-alert-error" role="alert">
                  {problem}
                </div>
              )}
              {reply.isError && (
                <div className="mc-alert mc-alert-error" role="alert">
                  {reply.error instanceof Error
                    ? reply.error.message
                    : "Could not send the message."}
                </div>
              )}
              <div className="mc-modal-actions" style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="mc-btn"
                  disabled={reply.isPending}
                  onClick={send}
                >
                  {reply.isPending ? "Sending…" : "Send"}
                </button>
              </div>
            </div>
          )}

          {!closed && (
            <div style={{ marginTop: 16 }}>
              {confirming ? (
                <div>
                  <p className="mc-meta" style={{ marginTop: 0 }}>
                    Close this request? You can open a new one later, but this
                    one cannot be reopened.
                  </p>
                  {close.isError && (
                    <div className="mc-alert mc-alert-error" role="alert">
                      {close.error instanceof Error
                        ? close.error.message
                        : "Could not close the request."}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      className="mc-btn-danger mc-btn-sm"
                      disabled={close.isPending}
                      onClick={() => close.mutate(t.id)}
                    >
                      Yes, close it
                    </button>
                    <button
                      type="button"
                      className="mc-btn-ghost mc-btn-sm"
                      onClick={() => setConfirming(false)}
                    >
                      Keep it open
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="mc-btn-ghost mc-btn-sm"
                  onClick={() => setConfirming(true)}
                >
                  Close this request
                </button>
              )}
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
