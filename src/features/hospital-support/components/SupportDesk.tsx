"use client";

import { useState } from "react";
import { LifeBuoy, Plus } from "lucide-react";

import { useTicketMutations, useTickets } from "@/features/support/hooks";
import {
  CATEGORIES,
  PRIORITIES,
  type TicketFilters,
} from "@/features/support/types";
import { formatZoned } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Modal } from "@/shared/ui/Modal";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import {
  BODY_MAX,
  PRIORITY_BADGE,
  STATE_FILTERS,
  STATUS_BADGE,
  SUBJECT_MAX,
  buildTicket,
  emptyTicket,
  ticketProblem,
  type TicketForm,
} from "../words";
import { TicketModal } from "./TicketModal";
import { SelectField } from "@/shared/ui/SelectField";

function NewRequest({
  onClose,
  onSent,
}: {
  onClose: () => void;
  onSent: (id: string) => void;
}) {
  const { open } = useTicketMutations();
  const [f, setF] = useState<TicketForm>(emptyTicket());
  const [problem, setProblem] = useState<string | null>(null);
  const set = (p: Partial<TicketForm>) => setF((x) => ({ ...x, ...p }));

  const submit = () => {
    const p = ticketProblem(f);
    setProblem(p);
    if (p) return;
    open.mutate(buildTicket(f), { onSuccess: (t) => onSent(t.id) });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="New request"
      subtitle="Ask the MomCare team for help. Answers come back here and by email."
    >
      <div className="mc-grid-even">
        <div style={{ gridColumn: "1 / -1" }}>
          <label className="mc-label" htmlFor="sup-subject">
            Subject (one line) <span className="mc-req">*</span>
          </label>
          <input
            id="sup-subject"
            className="mc-input"
            maxLength={SUBJECT_MAX}
            value={f.subject}
            onChange={(e) => set({ subject: e.target.value })}
          />
        </div>
        <div>
          <label className="mc-label" htmlFor="sup-category">
            What is it about
          </label>
          <SelectField
            id="sup-category"
            className="mc-input"
            value={f.category}
            onChange={(e) => set({ category: e.target.value })}
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </SelectField>
        </div>
        <div>
          <label className="mc-label" htmlFor="sup-priority">
            How urgent
          </label>
          <SelectField
            id="sup-priority"
            className="mc-input"
            value={f.priority}
            onChange={(e) => set({ priority: e.target.value })}
          >
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </SelectField>
        </div>
        <div style={{ gridColumn: "1 / -1" }}>
          <label className="mc-label" htmlFor="sup-body">
            Tell us what happened <span className="mc-req">*</span>
          </label>
          <textarea
            id="sup-body"
            className="mc-input"
            rows={6}
            maxLength={BODY_MAX}
            value={f.body}
            onChange={(e) => set({ body: e.target.value })}
          />
        </div>
      </div>
      <label className="mc-check" style={{ marginTop: 12 }}>
        <input
          type="checkbox"
          checked={f.confirmed}
          onChange={(e) => set({ confirmed: e.target.checked })}
        />
        This request has no patient details: no names, ID numbers, phone numbers
        or dates of birth.
      </label>
      {problem && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {problem}
        </div>
      )}
      {open.isError && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {open.error instanceof Error
            ? open.error.message
            : "Could not send the request."}
        </div>
      )}
      <div className="mc-modal-actions" style={{ marginTop: 20 }}>
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={open.isPending}
          onClick={submit}
        >
          {open.isPending ? "Sending…" : "Send request"}
        </button>
      </div>
    </Modal>
  );
}

/**
 * The hospital's requests to the MomCare team. The server's own rule is kept in plain sight: a request
 * carries no patient details, so there is no attachment and no record link here.
 */
export function SupportDesk({ zone }: { zone: string | null }) {
  const [filters, setFilters] = useState<TicketFilters>({
    state: "active",
    mine: false,
  });
  const list = useTickets(filters);
  const [creating, setCreating] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);

  return (
    <>
      {list.data?.notice && (
        <p className="mc-alert mc-alert-notice">{list.data.notice}</p>
      )}
      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Support</h2>
            <p className="mc-card-sub">
              Ask the MomCare team for help. Hospital admins see every request
              from this hospital; everyone else sees their own.
            </p>
          </div>
          <button
            type="button"
            className="mc-btn"
            onClick={() => setCreating(true)}
          >
            <Plus size={15} strokeWidth={2} aria-hidden />
            New request
          </button>
        </CardHeader>
        <CardBody>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "flex-end",
              gap: 16,
              marginBottom: 16,
            }}
          >
            <div>
              <label className="mc-label" htmlFor="sup-state">
                Show
              </label>
              <SelectField
                id="sup-state"
                className="mc-input mc-input-sm"
                style={{ minWidth: 180 }}
                value={filters.state}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    state: e.target.value as TicketFilters["state"],
                  })
                }
              >
                {STATE_FILTERS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </SelectField>
            </div>
            <label className="mc-check" style={{ paddingBottom: 6 }}>
              <input
                type="checkbox"
                checked={filters.mine}
                onChange={(e) =>
                  setFilters({ ...filters, mine: e.target.checked })
                }
              />
              Only the ones I opened
            </label>
          </div>

          {list.isPending ? (
            <RowSkeleton count={3} />
          ) : list.isError ? (
            <p className="mc-alert mc-alert-error" role="alert">
              {list.error instanceof Error
                ? list.error.message
                : "Could not load the requests."}
            </p>
          ) : list.data.tickets.length === 0 ? (
            <EmptyState
              icon={<LifeBuoy size={20} strokeWidth={1.9} aria-hidden />}
              title="No requests here"
              text="Nothing matches. Change the filters, or open a new request."
            />
          ) : (
            // Edge to edge inside the card body, so each row's hover band
            // reaches the card's sides like a table row does.
            <div
              className="mc-rows"
              style={{
                margin: "0 -20px -18px",
                borderTop: "1px solid var(--c-border-soft)",
              }}
            >
              {list.data.tickets.map((t) => (
                <article
                  key={t.id}
                  className="mc-row transition-colors duration-150 hover:bg-[var(--c-ground)]"
                  aria-label={`Request ${t.reference}`}
                >
                  <div className="mc-main">
                    <div className="mc-title">
                      {t.subject}{" "}
                      <span className={`mc-badge ${STATUS_BADGE[t.status]}`}>
                        {t.status_display}
                      </span>
                      {t.priority !== "normal" && (
                        <>
                          {" "}
                          <span
                            className={`mc-badge ${PRIORITY_BADGE[t.priority]}`}
                          >
                            {t.priority_display}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="mc-meta">
                      {t.reference} · {t.category_display} · opened by{" "}
                      {t.requester.is_me ? "you" : t.requester.name}
                    </div>
                    <div className="mc-hint" style={{ marginTop: 3 }}>
                      Last message {formatZoned(t.last_message_at, zone)}
                    </div>
                  </div>
                  <div className="mc-row-actions">
                    <button
                      type="button"
                      className="mc-btn-ghost mc-btn-sm"
                      aria-label={`Open ${t.reference}`}
                      onClick={() => setOpened(t.id)}
                    >
                      Open
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
      {creating && (
        <NewRequest
          onClose={() => setCreating(false)}
          onSent={(id) => {
            setCreating(false);
            setOpened(id);
          }}
        />
      )}
      {opened && (
        <TicketModal id={opened} zone={zone} onClose={() => setOpened(null)} />
      )}
    </>
  );
}
