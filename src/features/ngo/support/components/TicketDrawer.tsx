"use client";

import { useState } from "react";

import { useTicket, useTicketMutations } from "@/features/support/hooks";
import { Drawer } from "../../components/Drawer";
import {
  ErrorNote,
  Pill,
  btnPrimary,
  btnSmallDanger,
  field,
} from "../../components/ui";
import { STATUS_TONE } from "../tone";

export function TicketDrawer({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const ticket = useTicket(id);
  const { reply, close } = useTicketMutations();
  const [body, setBody] = useState("");
  const [confirming, setConfirming] = useState(false);
  const t = ticket.data;
  const closed = t?.status === "closed";

  return (
    <Drawer
      label="Support request"
      title={t ? `${t.reference}: ${t.subject}` : "Support request"}
      badges={t && <Pill tone={STATUS_TONE[t.status]}>{t.status_display}</Pill>}
      onClose={onClose}
    >
      <div className="space-y-5 px-5 pb-8">
        {ticket.isLoading && <p className="text-sm text-slate-500">Loading…</p>}
        <ErrorNote error={ticket.error} />
        {t && (
          <>
            <p className="text-xs text-slate-500">
              {t.category_display} · {t.priority_display} priority · opened by{" "}
              {t.requester.is_me ? "you" : t.requester.name} on{" "}
              {new Date(t.created_at).toLocaleDateString()}
            </p>
            <ul className="space-y-3">
              {t.messages?.map((m) => (
                <li
                  key={m.id}
                  className={`rounded-xl px-4 py-3 text-sm ${
                    m.from_platform
                      ? "bg-teal-50 text-slate-800"
                      : "bg-slate-50 text-slate-800"
                  }`}
                >
                  <p className="flex flex-wrap justify-between gap-2 text-xs font-semibold text-slate-600">
                    <span>{m.author_name}</span>
                    <span className="font-normal text-slate-500">
                      {new Date(m.created_at).toLocaleString()}
                    </span>
                  </p>
                  <p
                    className={`mt-1 whitespace-pre-wrap ${
                      m.redacted ? "italic text-slate-500" : ""
                    }`}
                  >
                    {m.body}
                  </p>
                </li>
              ))}
            </ul>

            {closed ? (
              <p className="text-sm text-slate-600">
                This request is closed. Open a new one if you need more help.
              </p>
            ) : (
              <form
                className="space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  reply.mutate(
                    { id: t.id, body },
                    { onSuccess: () => setBody("") }
                  );
                }}
              >
                <label className="block text-sm font-medium text-slate-700">
                  Add a message
                  <textarea
                    required
                    rows={4}
                    maxLength={5000}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className={`${field} mt-1`}
                  />
                </label>
                <p className="text-xs text-slate-500">{t.notice}</p>
                <ErrorNote error={reply.error} />
                <button
                  type="submit"
                  className={btnPrimary}
                  disabled={reply.isPending || !body.trim()}
                >
                  {reply.isPending ? "Sending…" : "Send"}
                </button>
              </form>
            )}

            {!closed && (
              <div>
                {confirming ? (
                  <div className="space-y-2">
                    <p className="text-sm text-slate-700">
                      Close this request? You can open a new one later, but this
                      one cannot be reopened.
                    </p>
                    <ErrorNote error={close.error} />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className={btnSmallDanger}
                        disabled={close.isPending}
                        onClick={() => close.mutate(t.id)}
                      >
                        Yes, close it
                      </button>
                      <button
                        type="button"
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        onClick={() => setConfirming(false)}
                      >
                        Keep it open
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className={btnSmallDanger}
                    onClick={() => setConfirming(true)}
                  >
                    Close this request
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </Drawer>
  );
}
