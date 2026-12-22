"use client";

import { useState } from "react";
import {
  Bug,
  Database,
  Lightbulb,
  LifeBuoy,
  MessageSquarePlus,
  Plus,
  ReceiptText,
  ShieldAlert,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { Dot, Empty, FormCard } from "@/features/ngo/components/blocks";
import { ListSkeleton } from "@/features/ngo/components/NgoSkeletons";
import {
  ErrorNote,
  PageHeader,
  Pill,
  btnGhost,
  btnPrimary,
  field,
} from "@/features/ngo/components/ui";
import { ago } from "@/features/ngo/components/when";
import { TicketThread } from "@/features/ngo/support/components/TicketThread";
import { PRIORITY_TONE, STATUS_TONE } from "@/features/ngo/support/tone";
import { useTicketMutations, useTickets } from "@/features/support/hooks";
import {
  CATEGORIES,
  PRIORITIES,
  type Ticket,
  type TicketCategory,
  type TicketFilters,
  type TicketInput,
} from "@/features/support/types";
import { SelectField } from "@/shared/ui/SelectField";

const BLANK = {
  subject: "",
  category: "other" as TicketInput["category"],
  priority: "normal" as TicketInput["priority"],
  body: "",
  confirmed: false,
};

const CATEGORY_ICON: Record<TicketCategory, LucideIcon> = {
  account: UserRound,
  billing: ReceiptText,
  bug: Bug,
  data_correction: Database,
  feature_request: Lightbulb,
  other: LifeBuoy,
};

/** On a wide screen the first request is open beside the list. */
const wide = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(min-width: 1100px)").matches === true;

export default function NgoSupportPage() {
  const [filters, setFilters] = useState<TicketFilters>({
    state: "active",
    mine: false,
  });
  const list = useTickets(filters);
  const { open: openTicket } = useTicketMutations();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(BLANK);
  const [chosen, setChosen] = useState<string | null>(null);
  const [roomy] = useState(wide);
  const notice = list.data?.notice;
  const tickets = list.data?.tickets;
  const opened = chosen ?? (roomy && tickets?.length ? tickets[0].id : null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    openTicket.mutate(
      {
        subject: form.subject.trim(),
        category: form.category,
        priority: form.priority,
        body: form.body.trim(),
        confirm_no_patient_details: true,
      },
      {
        onSuccess: (t) => {
          setCreating(false);
          setForm(BLANK);
          setChosen(t.id);
        },
      }
    );
  };

  return (
    <div className="ngo-stack">
      <PageHeader
        title="Support"
        subtitle="Ask the MomCare team for help. Answers come back here and by email."
        action={
          !creating ? (
            <button
              type="button"
              className={btnPrimary}
              onClick={() => setCreating(true)}
            >
              <Plus size={17} strokeWidth={1.9} aria-hidden />
              New request
            </button>
          ) : undefined
        }
      />

      {notice && (
        <p className="ngo-note">
          <ShieldAlert size={18} strokeWidth={1.9} aria-hidden />
          <span>{notice}</span>
        </p>
      )}

      {creating && (
        <FormCard
          icon={MessageSquarePlus}
          title="New request"
          text="One problem per request. The team answers here and by email."
          onSubmit={submit}
        >
          <label className="ngo-field ngo-wide">
            Subject (one line)
            <input
              required
              maxLength={150}
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className={field}
            />
          </label>
          <label className="ngo-field">
            What is it about
            <SelectField
              value={form.category}
              onChange={(e) =>
                setForm({
                  ...form,
                  category: e.target.value as TicketInput["category"],
                })
              }
              className={field}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </SelectField>
          </label>
          <label className="ngo-field">
            How urgent
            <SelectField
              value={form.priority}
              onChange={(e) =>
                setForm({
                  ...form,
                  priority: e.target.value as TicketInput["priority"],
                })
              }
              className={field}
            >
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </SelectField>
          </label>
          <label className="ngo-field ngo-wide">
            Tell us what happened
            <textarea
              required
              rows={6}
              maxLength={5000}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              className={field}
            />
          </label>
          <label className="ngo-check ngo-wide" data-top="true">
            <input
              type="checkbox"
              checked={form.confirmed}
              onChange={(e) =>
                setForm({ ...form, confirmed: e.target.checked })
              }
            />
            This request has no patient or beneficiary details: no names, ID
            numbers, phone numbers or dates of birth.
          </label>
          <div className="ngo-wide ngo-stackgap">
            <ErrorNote error={openTicket.error} />
            <div className="ngo-actions">
              <button
                type="submit"
                className={btnPrimary}
                disabled={openTicket.isPending || !form.confirmed}
              >
                {openTicket.isPending ? "Sending…" : "Send request"}
              </button>
              <button
                type="button"
                className={btnGhost}
                onClick={() => setCreating(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </FormCard>
      )}

      <ErrorNote error={list.error} />

      <div
        className="ngo-card ngo-chat"
        data-open={opened !== null || undefined}
      >
        <aside className="ngo-chat-list" aria-label="Your requests">
          <div className="ngo-chat-tools">
            <h2 className="ngo-card-title">
              Requests
              {tickets && (
                <span className="ngo-card-total">{tickets.length}</span>
              )}
            </h2>
            <SelectField
              aria-label="Filter by state"
              value={filters.state}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  state: e.target.value as TicketFilters["state"],
                })
              }
              className={field}
            >
              <option value="active">Open requests</option>
              <option value="ended">Resolved or closed</option>
              <option value="">All</option>
            </SelectField>
            <label className="ngo-check">
              <input
                type="checkbox"
                className="ngo-switch"
                checked={filters.mine}
                onChange={(e) =>
                  setFilters({ ...filters, mine: e.target.checked })
                }
              />
              Only the ones I opened
            </label>
          </div>
          {list.isLoading && <ListSkeleton rows={4} />}
          {tickets?.length === 0 && (
            <Empty
              icon={LifeBuoy}
              tone="lime"
              title="No requests here."
              text={
                filters.state === "active"
                  ? "Nothing is waiting on the team."
                  : undefined
              }
            />
          )}
          <ul className="ngo-chat-items">
            {tickets?.map((t) => (
              <TicketItem
                key={t.id}
                t={t}
                picked={opened === t.id}
                onOpen={() => setChosen(t.id)}
              />
            ))}
          </ul>
        </aside>

        {opened ? (
          <TicketThread
            key={opened}
            id={opened}
            listNotice={notice}
            onBack={() => setChosen(null)}
          />
        ) : (
          <div className="ngo-chat-none">
            <Empty
              icon={MessageSquarePlus}
              title="Choose a request to read it"
              text="Or open a new one. Never put patient details in it."
            />
          </div>
        )}
      </div>
    </div>
  );
}

function TicketItem({
  t,
  picked,
  onOpen,
}: {
  t: Ticket;
  picked: boolean;
  onOpen: () => void;
}) {
  const waitingOnUs = t.status === "waiting_on_customer";
  return (
    <li>
      <button
        type="button"
        className="ngo-chat-item"
        aria-current={picked || undefined}
        aria-label={`Open ${t.reference}`}
        aria-describedby={`ticket-${t.id}`}
        onClick={onOpen}
      >
        <Dot
          icon={CATEGORY_ICON[t.category] ?? LifeBuoy}
          tone={waitingOnUs ? "lime" : picked ? "main" : "soft"}
          size={18}
        />
        <span className="ngo-item-main" id={`ticket-${t.id}`}>
          <span className="ngo-item-title">{t.subject}</span>
          <span className="ngo-item-sub">
            <span>{t.reference}</span> ·{" "}
            <span>{t.requester.is_me ? "You" : t.requester.name}</span> ·{" "}
            {ago(t.last_message_at)}
          </span>
          <span className="ngo-badges">
            <Pill tone={STATUS_TONE[t.status]}>{t.status_display}</Pill>
            {t.priority !== "normal" && (
              <Pill tone={PRIORITY_TONE[t.priority]}>{t.priority_display}</Pill>
            )}
          </span>
        </span>
      </button>
    </li>
  );
}
