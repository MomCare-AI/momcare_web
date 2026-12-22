"use client";

import { useState } from "react";
import { ArrowLeft, LifeBuoy, Lock } from "lucide-react";

import { useTicket, useTicketMutations } from "@/features/support/hooks";
import { Bubble, Composer } from "../../components/Chat";
import { ErrorNote, Pill, btnSmall, btnSmallDanger } from "../../components/ui";
import { day } from "../../components/when";
import { Loader } from "@/shared/ui/Loader";
import { STATUS_TONE } from "../tone";

/**
 * One request as a conversation: the MomCare team at the left, the NGO's own
 * people at the right in green.
 */
export function TicketThread({
  id,
  listNotice,
  onBack,
}: {
  id: string;
  /** The page shows this already; it is not repeated under the box. */
  listNotice?: string;
  /** Back to the list, on a phone where the list is out of view. */
  onBack: () => void;
}) {
  const ticket = useTicket(id);
  const { reply, close } = useTicketMutations();
  const [body, setBody] = useState("");
  const [confirming, setConfirming] = useState(false);
  const t = ticket.data;
  const closed = t?.status === "closed";

  return (
    <section className="ngo-thread-pane" aria-label="Support request">
      <div className="ngo-thread-head">
        <button
          type="button"
          className="mc-iconbtn ngo-thread-back"
          aria-label="All requests"
          onClick={onBack}
        >
          <ArrowLeft size={18} strokeWidth={1.9} aria-hidden />
        </button>
        <div className="ngo-item-main">
          <h2 className="ngo-card-title">
            {t ? t.subject : "Support request"}
          </h2>
          {t && (
            <p className="ngo-card-note">
              {t.reference} · {t.category_display} · {t.priority_display}{" "}
              priority · opened by{" "}
              {t.requester.is_me ? "you" : t.requester.name} on{" "}
              {day(t.created_at)}
            </p>
          )}
        </div>
        {t && <Pill tone={STATUS_TONE[t.status]}>{t.status_display}</Pill>}
        {t && !closed && !confirming && (
          <button
            type="button"
            className={btnSmallDanger}
            onClick={() => setConfirming(true)}
          >
            Close this request
          </button>
        )}
      </div>

      {t && !closed && confirming && (
        <div className="ngo-box ngo-stackgap">
          <p className="ngo-text">
            Close this request? You can open a new one later, but this one
            cannot be reopened.
          </p>
          <ErrorNote error={close.error} />
          <div className="ngo-actions">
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
              className={btnSmall}
              onClick={() => setConfirming(false)}
            >
              Keep it open
            </button>
          </div>
        </div>
      )}

      <div className="ngo-thread-body">
        {ticket.isLoading && (
          <Loader kind="chat" label="Loading the messages" />
        )}
        <ErrorNote error={ticket.error} />
        {t && (
          <ul className="ngo-thread">
            {t.messages?.map((m) => (
              <Bubble
                key={m.id}
                mine={!m.from_platform}
                icon={LifeBuoy}
                faceId={m.author_name}
                author={m.author_name}
                at={m.created_at}
              >
                {m.redacted ? (
                  <span className="ngo-italic">{m.body}</span>
                ) : (
                  m.body
                )}
              </Bubble>
            ))}
          </ul>
        )}
      </div>

      {t &&
        (closed ? (
          <p className="ngo-thread-closed">
            <Lock size={16} strokeWidth={1.9} aria-hidden />
            This request is closed. Open a new one if you need more help.
          </p>
        ) : (
          <div className="ngo-thread-foot">
            <ErrorNote error={reply.error} />
            <Composer
              label="Add a message"
              placeholder="Write to the MomCare team"
              value={body}
              onChange={setBody}
              maxLength={5000}
              busy={reply.isPending}
              onSend={() =>
                reply.mutate(
                  { id: t.id, body },
                  { onSuccess: () => setBody("") }
                )
              }
            />
            {t.notice && t.notice !== listNotice && (
              <p className="ngo-hint">{t.notice}</p>
            )}
          </div>
        ))}
    </section>
  );
}
