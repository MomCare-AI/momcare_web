"use client";

import { useContext, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  CircleCheck,
  CircleX,
  LockKeyhole,
  MessageCircleReply,
  MessageSquarePlus,
  SendHorizontal,
  ShieldAlert,
} from "lucide-react";

import { PortalContext } from "@/app/(portal)/dashboard/portal";
import { LogoIcon } from "@/core/brand/Logo";
import { useTicket, useTicketMutations } from "@/features/support/hooks";
import type { Ticket, TicketMessage } from "@/features/support/types";
import { Face } from "@/shared/faces/Face";
import { formatClock, formatZoned } from "@/shared/lib/zoned";
import { InitialsAvatar } from "@/shared/ui/InitialsAvatar";
import { Loader } from "@/shared/ui/Loader";

import {
  BODY_MAX,
  PRIORITY_BADGE,
  REMOVED_TEXT,
  STATUS_BADGE,
  STATUS_SAID,
  byDay,
  replyProblem,
} from "../words";
import s from "./support.module.css";

/** Whoever is signed in, when the portal is around this screen. */
function useMe(): { id: string; name: string } | null {
  const user = useContext(PortalContext)?.user;
  if (!user) return null;
  return { id: user.id, name: `${user.first_name} ${user.last_name}`.trim() };
}

/** `Mon 7 Dec` in the hospital's own calendar, for the line between days. */
const dayLine = (iso: string, zone: string | null) =>
  formatZoned(iso, zone).split(",")[0];

function Bubble({
  message,
  zone,
  meId,
  mine,
  sending,
}: {
  message: Pick<
    TicketMessage,
    "from_platform" | "author_name" | "body" | "redacted"
  > & { created_at: string | null };
  zone: string | null;
  meId: string | null;
  mine: boolean;
  sending?: boolean;
}) {
  const name = message.from_platform ? "MomCare team" : message.author_name;
  return (
    <article
      className={s.message}
      data-side={message.from_platform ? "team" : mine ? "me" : "colleague"}
      data-sending={sending || undefined}
      aria-label={
        message.created_at
          ? `${name} on ${formatZoned(message.created_at, zone)}`
          : `${name}, sending`
      }
    >
      <span className={s.picture} aria-hidden>
        {message.from_platform ? (
          <LogoIcon labelled={false} />
        ) : mine && meId ? (
          <Face kind="staff" id={meId} size={36} />
        ) : (
          <InitialsAvatar name={message.author_name} size={36} />
        )}
      </span>
      <div className={s.said}>
        <p className={s.byline}>
          <strong>{name}</strong>
          <span>
            {message.created_at
              ? formatClock(message.created_at, zone)
              : "Sending…"}
          </span>
        </p>
        <p className={s.bubble} data-removed={message.redacted || undefined}>
          {message.redacted ? REMOVED_TEXT : message.body}
        </p>
      </div>
    </article>
  );
}

/** One request as a conversation: its messages, a box to answer in and, while it is open, a way to close it. */
export function Conversation({
  id,
  zone,
  onBack,
}: {
  id: string;
  zone: string | null;
  /** Back to the list, on a phone. */
  onBack: () => void;
}) {
  const ticket = useTicket(id, true);
  const { reply, close } = useTicketMutations();
  const me = useMe();
  const [body, setBody] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const t = ticket.data;
  const closed = t?.status === "closed";
  const messages = t?.messages ?? [];
  const count = messages.length + (reply.isPending ? 1 : 0);

  // The newest message is what a conversation opens on, and stays on.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count, id]);

  const send = () => {
    const p = replyProblem(body);
    setProblem(p);
    if (p || !t || reply.isPending) return;
    const written = body;
    setBody("");
    reply.mutate(
      { id: t.id, body: written },
      // Refused or lost: the words go back in the box, never away.
      { onError: () => setBody((now) => now || written) }
    );
  };

  const isMine = (m: Pick<TicketMessage, "from_platform" | "author_name">) =>
    !m.from_platform &&
    (m.author_name === me?.name ||
      (Boolean(t?.requester.is_me) && m.author_name === t?.requester.name));

  return (
    <section
      className={s.thread}
      aria-label={t ? `Conversation ${t.reference}` : "Conversation"}
    >
      <header className={s.threadHead}>
        <button
          type="button"
          className={`mc-iconbtn ${s.back}`}
          onClick={onBack}
          aria-label="Back to your requests"
        >
          <ArrowLeft size={20} strokeWidth={1.9} aria-hidden />
        </button>
        <div className={s.threadTitle}>
          <h2>{t ? t.subject : "Support request"}</h2>
          {t && (
            <p className={s.meta}>
              {t.category_display} · {t.priority_display} priority · opened by{" "}
              {t.requester.is_me ? "you" : t.requester.name} on{" "}
              {formatZoned(t.created_at, zone)}
            </p>
          )}
        </div>
        {t && (
          <div className={s.threadState}>
            <span className={`mc-badge ${STATUS_BADGE[t.status]}`}>
              {t.status_display}
            </span>
            {!closed && !confirming && (
              <button
                type="button"
                className="mc-btn-ghost mc-btn-sm"
                onClick={() => setConfirming(true)}
              >
                <CircleX size={16} strokeWidth={1.9} aria-hidden />
                Close this request
              </button>
            )}
          </div>
        )}
      </header>

      {t && !closed && confirming && (
        <div className={s.confirm}>
          <p>
            Close this request? You can open a new one later, but this one
            cannot be reopened.
          </p>
          <div>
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
          {close.isError && (
            <p className={s.refused} role="alert">
              {close.error instanceof Error
                ? close.error.message
                : "Could not close the request."}
            </p>
          )}
        </div>
      )}

      <div
        className={s.messages}
        ref={scroller}
        role="log"
        aria-label="Messages"
        tabIndex={0}
      >
        {ticket.isPending && (
          <Loader kind="chat" label="Opening the conversation" />
        )}
        {ticket.isError && !t && (
          <p className="mc-alert mc-alert-error" role="alert">
            {ticket.error instanceof Error
              ? ticket.error.message
              : "Could not load this request."}
          </p>
        )}
        {byDay(messages, zone).map((group) => (
          <div key={group.day}>
            <p className={s.dayLine}>
              <span>{dayLine(group.day, zone)}</span>
            </p>
            {group.messages.map((m) => (
              <Bubble
                key={m.id}
                message={m}
                zone={zone}
                meId={me?.id ?? null}
                mine={isMine(m)}
              />
            ))}
          </div>
        ))}
        {reply.isPending && reply.variables && (
          <Bubble
            message={{
              from_platform: false,
              author_name: me?.name || t?.requester.name || "You",
              body: reply.variables.body.trim(),
              redacted: false,
              created_at: null,
            }}
            zone={zone}
            meId={me?.id ?? null}
            mine
            sending
          />
        )}
      </div>

      {t && (
        <footer className={s.foot}>
          <p className={s.standing} data-status={t.status}>
            {closed ? (
              <LockKeyhole size={16} strokeWidth={1.9} aria-hidden />
            ) : t.status === "waiting_on_customer" ? (
              <MessageCircleReply size={16} strokeWidth={1.9} aria-hidden />
            ) : (
              <Check size={16} strokeWidth={1.9} aria-hidden />
            )}
            {STATUS_SAID[t.status]}
          </p>
          {!closed && (
            <>
              {(problem || reply.isError) && (
                <div className={s.refused} role="alert">
                  {problem ??
                    (reply.error instanceof Error
                      ? reply.error.message
                      : "Could not send the message.")}
                </div>
              )}
              <div className={s.composer}>
                <label className="sr-only" htmlFor="ticket-reply">
                  Add a message
                </label>
                <textarea
                  id="ticket-reply"
                  rows={1}
                  maxLength={BODY_MAX}
                  placeholder="Write a message"
                  value={body}
                  onChange={(e) => {
                    setBody(e.target.value);
                    if (problem) setProblem(null);
                  }}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault();
                      send();
                    }
                  }}
                />
                <button
                  type="button"
                  className="mc-btn"
                  disabled={reply.isPending}
                  onClick={send}
                >
                  <SendHorizontal size={17} strokeWidth={1.9} aria-hidden />
                  {reply.isPending ? "Sending…" : "Send"}
                </button>
              </div>
              <p className={s.warning}>
                <ShieldAlert size={15} strokeWidth={1.9} aria-hidden />
                <span>{t.notice}</span>
              </p>
            </>
          )}
        </footer>
      )}
    </section>
  );
}

/** Beside the conversation on a wide screen: how far the request has come, and what it is. */
export function RequestFacts({
  id,
  zone,
}: {
  id: string;
  zone: string | null;
}) {
  const { data: t } = useTicket(id, true);
  if (!t) return <aside className={s.facts} aria-hidden />;
  return (
    <aside className={s.facts} aria-label="About this request">
      <h2>Progress</h2>
      <Progress ticket={t} zone={zone} />
      <h2>Details</h2>
      <dl>
        <div>
          <dt>Number</dt>
          <dd>{t.reference}</dd>
        </div>
        <div>
          <dt>About</dt>
          <dd>{t.category_display}</dd>
        </div>
        <div>
          <dt>Priority</dt>
          <dd>
            <span className={`mc-badge ${PRIORITY_BADGE[t.priority]}`}>
              {t.priority_display}
            </span>
          </dd>
        </div>
        <div>
          <dt>Opened by</dt>
          <dd>{t.requester.is_me ? "You" : t.requester.name}</dd>
        </div>
      </dl>
    </aside>
  );
}

function Progress({
  ticket: t,
  zone,
}: {
  ticket: Ticket;
  zone: string | null;
}) {
  const answer = t.messages?.find((m) => m.from_platform);
  const steps = [
    { label: "Sent", at: t.created_at, Icon: MessageSquarePlus, waiting: "" },
    {
      label: "Answered",
      at: answer?.created_at ?? null,
      Icon: MessageCircleReply,
      waiting: t.assigned
        ? "Someone at MomCare is working on it"
        : "Waiting for somebody to take it",
    },
    {
      label: "Resolved",
      at: t.resolved_at,
      Icon: CircleCheck,
      waiting: "Not yet",
    },
    { label: "Closed", at: t.closed_at, Icon: LockKeyhole, waiting: "Not yet" },
  ];
  return (
    <ol className={s.progress}>
      {steps.map(({ label, at, Icon, waiting }) => (
        <li key={label} data-done={at ? "true" : undefined}>
          <span className={s.stepIcon} aria-hidden>
            <Icon size={17} strokeWidth={1.9} />
          </span>
          <div>
            <b>{label}</b>
            <span>{at ? formatZoned(at, zone) : waiting}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
