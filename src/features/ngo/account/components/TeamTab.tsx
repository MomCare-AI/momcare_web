"use client";

import { useState } from "react";

import {
  ErrorNote,
  InfoNote,
  Panel,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  btnSmallDanger,
  field,
} from "../../components/ui";
import { useInviteMember, useMemberAction, useNgoMembers } from "../hooks";
import type { MemberInvite, MemberRole, NgoMember } from "../types";
import { SelectField } from "@/shared/ui/SelectField";

const ROLE_LABEL: Record<string, string> = {
  ngo_admin: "Administrator",
  ngo_coordinator: "Coordinator",
  ngo_field_worker: "Field worker",
};

const EMPTY: MemberInvite = {
  email: "",
  first_name: "",
  last_name: "",
  phone: "",
  role: "ngo_coordinator",
};

function statusOf(m: NgoMember) {
  if (!m.is_active) return <Pill tone="slate">Deactivated</Pill>;
  if (m.invite_pending) return <Pill tone="amber">Invitation pending</Pill>;
  return <Pill tone="green">Active</Pill>;
}

/** The invited message depends on whether the email actually left. */
function inviteNotice(sent: boolean, status: string) {
  if (sent && status === "queued") return "Invitation is being sent.";
  if (sent) return "Invitation sent.";
  return "The member was added, but the invitation email could not be sent. Use “Resend invitation” to try again.";
}

export function TeamTab({ canManage }: { canManage: boolean }) {
  const members = useNgoMembers();
  const invite = useInviteMember();
  const act = useMemberAction();
  const [form, setForm] = useState<MemberInvite>(EMPTY);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // The member whose deactivation is awaiting a second click.
  const [confirming, setConfirming] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    invite.mutate(form, {
      onSuccess: (m) => {
        setNotice(inviteNotice(m.email_sent, m.email_status));
        setForm(EMPTY);
        setOpen(false);
      },
    });
  };

  const run = (id: string, action: "resend" | "deactivate" | "reactivate") => {
    setNotice(null);
    act.mutate(
      { id, action },
      {
        onSuccess: (out) => {
          setConfirming(null);
          if (out.detail) setNotice(out.detail);
        },
      }
    );
  };

  return (
    <div className="mt-6 space-y-4">
      {canManage && (
        <div className="flex justify-end">
          {!open && (
            <button
              type="button"
              className={btnPrimary}
              onClick={() => setOpen(true)}
            >
              Invite a member
            </button>
          )}
        </div>
      )}

      {canManage && open && (
        <Panel title="Invite a member">
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["first_name", "First name", "text", true],
                ["last_name", "Last name", "text", false],
                ["email", "Email", "email", true],
                ["phone", "Phone (optional)", "tel", false],
              ] as const
            ).map(([key, label, type, required]) => (
              <div key={key}>
                <label
                  htmlFor={`invite-${key}`}
                  className="text-sm font-medium text-slate-700"
                >
                  {label}
                </label>
                <input
                  id={`invite-${key}`}
                  type={type}
                  required={required}
                  value={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  className={`${field} mt-1`}
                />
              </div>
            ))}
            <div>
              <label
                htmlFor="invite-role"
                className="text-sm font-medium text-slate-700"
              >
                Role
              </label>
              <SelectField
                id="invite-role"
                value={form.role}
                onChange={(e) =>
                  setForm({ ...form, role: e.target.value as MemberRole })
                }
                className={`${field} mt-1`}
              >
                <option value="ngo_coordinator">Coordinator</option>
                <option value="ngo_admin">Administrator</option>
                <option value="ngo_field_worker">
                  Field worker (app only)
                </option>
              </SelectField>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-slate-500">
                They receive an email to set their own password. Nobody is given
                a password by an administrator.
              </p>
              <ErrorNote error={invite.error} />
              <div className="mt-3 flex gap-2">
                <button
                  type="submit"
                  disabled={invite.isPending}
                  className={btnPrimary}
                >
                  {invite.isPending ? "Sending…" : "Send invitation"}
                </button>
                <button
                  type="button"
                  className={btnGhost}
                  onClick={() => {
                    setOpen(false);
                    setForm(EMPTY);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        </Panel>
      )}

      {notice && <InfoNote>{notice}</InfoNote>}
      <ErrorNote error={act.error} />

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Last sign-in</th>
              {canManage && <th className="px-4 py-3">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.isLoading && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={5}>
                  Loading the team…
                </td>
              </tr>
            )}
            {members.data?.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">
                    {`${m.first_name} ${m.last_name}`.trim() || m.email}
                  </p>
                  <p className="text-xs text-slate-500">{m.email}</p>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {ROLE_LABEL[m.role] ?? m.role_name ?? m.role}
                </td>
                <td className="px-4 py-3">{statusOf(m)}</td>
                <td className="px-4 py-3 text-slate-600">
                  {m.last_login
                    ? new Date(m.last_login).toLocaleString()
                    : "Never"}
                </td>
                {canManage && (
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {m.is_active && m.invite_pending && (
                        <button
                          type="button"
                          className={btnSmall}
                          disabled={act.isPending}
                          onClick={() => run(m.id, "resend")}
                        >
                          Resend invitation
                        </button>
                      )}
                      {m.is_active && confirming !== m.id && (
                        <button
                          type="button"
                          className={btnSmallDanger}
                          disabled={act.isPending}
                          onClick={() => setConfirming(m.id)}
                        >
                          Deactivate
                        </button>
                      )}
                      {m.is_active && confirming === m.id && (
                        <>
                          <button
                            type="button"
                            className={btnSmallDanger}
                            disabled={act.isPending}
                            onClick={() => run(m.id, "deactivate")}
                          >
                            Confirm: sign them out and deactivate
                          </button>
                          <button
                            type="button"
                            className={btnSmall}
                            onClick={() => setConfirming(null)}
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {!m.is_active && (
                        <button
                          type="button"
                          className={btnSmall}
                          disabled={act.isPending}
                          onClick={() => run(m.id, "reactivate")}
                        >
                          Reactivate
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
