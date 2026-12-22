"use client";

import { useState } from "react";
import { Send } from "lucide-react";

import { useTicketMutations } from "@/features/support/hooks";
import { CATEGORIES, PRIORITIES } from "@/features/support/types";
import { Modal } from "@/shared/ui/Modal";
import { SelectField } from "@/shared/ui/SelectField";

import {
  BODY_MAX,
  SUBJECT_MAX,
  buildTicket,
  emptyTicket,
  ticketProblem,
  type TicketForm,
} from "../words";

/** The form that starts a conversation with the MomCare team. */
export function NewRequest({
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
      <div className="mc-formgrid">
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
      <label className="mc-check">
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
          <Send size={16} strokeWidth={1.9} aria-hidden />
          {open.isPending ? "Sending…" : "Send request"}
        </button>
      </div>
    </Modal>
  );
}
