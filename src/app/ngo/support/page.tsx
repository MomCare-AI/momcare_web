"use client";

import { useState } from "react";

import {
  ErrorNote,
  InfoNote,
  PageHeader,
  Panel,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  field,
} from "@/features/ngo/components/ui";
import { TicketDrawer } from "@/features/ngo/support/components/TicketDrawer";
import { PRIORITY_TONE, STATUS_TONE } from "@/features/ngo/support/tone";
import { useTicketMutations, useTickets } from "@/features/support/hooks";
import {
  CATEGORIES,
  PRIORITIES,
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

export default function NgoSupportPage() {
  const [filters, setFilters] = useState<TicketFilters>({
    state: "active",
    mine: false,
  });
  const list = useTickets(filters);
  const { open: openTicket } = useTicketMutations();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(BLANK);
  const [opened, setOpened] = useState<string | null>(null);
  const notice = list.data?.notice;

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
          setOpened(t.id);
        },
      }
    );
  };

  return (
    <>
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
              New request
            </button>
          ) : undefined
        }
      />

      {notice && <InfoNote>{notice}</InfoNote>}

      {creating && (
        <div className="mt-6">
          <Panel title="New request">
            <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                Subject (one line)
                <input
                  required
                  maxLength={150}
                  value={form.subject}
                  onChange={(e) =>
                    setForm({ ...form, subject: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                What is it about
                <SelectField
                  value={form.category}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      category: e.target.value as TicketInput["category"],
                    })
                  }
                  className={`${field} mt-1`}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </SelectField>
              </label>
              <label className="text-sm font-medium text-slate-700">
                How urgent
                <SelectField
                  value={form.priority}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      priority: e.target.value as TicketInput["priority"],
                    })
                  }
                  className={`${field} mt-1`}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </SelectField>
              </label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                Tell us what happened
                <textarea
                  required
                  rows={6}
                  maxLength={5000}
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                  className={`${field} mt-1`}
                />
              </label>
              <label className="flex items-start gap-2 text-sm text-slate-700 sm:col-span-2">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-teal-600"
                  checked={form.confirmed}
                  onChange={(e) =>
                    setForm({ ...form, confirmed: e.target.checked })
                  }
                />
                This request has no patient or beneficiary details: no names, ID
                numbers, phone numbers or dates of birth.
              </label>
              <div className="sm:col-span-2">
                <ErrorNote error={openTicket.error} />
                <div className="mt-3 flex gap-2">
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
            </form>
          </Panel>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <SelectField
          aria-label="Filter by state"
          value={filters.state}
          onChange={(e) =>
            setFilters({
              ...filters,
              state: e.target.value as TicketFilters["state"],
            })
          }
          className={`${field} max-w-xs`}
        >
          <option value="active">Open requests</option>
          <option value="ended">Resolved or closed</option>
          <option value="">All</option>
        </SelectField>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="h-4 w-4 accent-teal-600"
            checked={filters.mine}
            onChange={(e) => setFilters({ ...filters, mine: e.target.checked })}
          />
          Only the ones I opened
        </label>
      </div>

      <ErrorNote error={list.error} />

      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Request</th>
              <th className="px-4 py-3">About</th>
              <th className="px-4 py-3">Opened by</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Last message</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.isLoading && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={6}>
                  Loading…
                </td>
              </tr>
            )}
            {list.data?.tickets.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={6}>
                  No requests here.
                </td>
              </tr>
            )}
            {list.data?.tickets.map((t) => (
              <tr key={t.id} className="align-top">
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{t.subject}</p>
                  <p className="text-xs text-slate-500">{t.reference}</p>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {t.category_display}
                  {t.priority !== "normal" && (
                    <span className="ml-2">
                      <Pill tone={PRIORITY_TONE[t.priority]}>
                        {t.priority_display}
                      </Pill>
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {t.requester.is_me ? "You" : t.requester.name}
                </td>
                <td className="px-4 py-3">
                  <Pill tone={STATUS_TONE[t.status]}>{t.status_display}</Pill>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {new Date(t.last_message_at).toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    className={btnSmall}
                    aria-label={`Open ${t.reference}`}
                    onClick={() => setOpened(t.id)}
                  >
                    Open
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {opened && <TicketDrawer id={opened} onClose={() => setOpened(null)} />}
    </>
  );
}
