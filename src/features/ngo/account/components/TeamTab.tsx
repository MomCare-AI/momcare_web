"use client";

import { useState } from "react";

import { MailPlus, Plus, UsersRound } from "lucide-react";

import {
  Card,
  EmptyRow,
  FormCard,
  Person,
  TableCard,
} from "../../components/blocks";
import { TableRowsSkeleton } from "../../components/NgoSkeletons";
import {
  ErrorNote,
  InfoNote,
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
import { HubAside } from "@/shared/ui/HubAside";
import { ShareRows } from "@/shared/ui/charts";
import { dayTime } from "../../components/when";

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

  const name = (m: NgoMember) =>
    `${m.first_name} ${m.last_name}`.trim() || m.email;
  const cols = canManage ? 5 : 4;

  return (
    <>
      {canManage && !open && (
        <HubAside>
          <button
            type="button"
            className={btnPrimary}
            onClick={() => setOpen(true)}
          >
            <Plus size={17} strokeWidth={1.9} aria-hidden />
            Invite a member
          </button>
        </HubAside>
      )}

      {canManage && open && (
        <FormCard
          icon={MailPlus}
          title="Invite a member"
          text="They receive an email to set their own password. Nobody is given a password by an administrator."
          onSubmit={submit}
        >
          {(
            [
              ["first_name", "First name", "text", true],
              ["last_name", "Last name", "text", false],
              ["email", "Email", "email", true],
              ["phone", "Phone (optional)", "tel", false],
            ] as const
          ).map(([key, label, type, required]) => (
            <label key={key} className="ngo-field">
              {label}
              <input
                id={`invite-${key}`}
                type={type}
                required={required}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className={field}
              />
            </label>
          ))}
          <label className="ngo-field">
            Role
            <SelectField
              id="invite-role"
              value={form.role}
              onChange={(e) =>
                setForm({ ...form, role: e.target.value as MemberRole })
              }
              className={field}
            >
              <option value="ngo_coordinator">Coordinator</option>
              <option value="ngo_admin">Administrator</option>
              <option value="ngo_field_worker">Field worker (app only)</option>
            </SelectField>
          </label>
          <div className="ngo-wide ngo-stackgap">
            <ErrorNote error={invite.error} />
            <div className="ngo-actions">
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
        </FormCard>
      )}

      {notice && <InfoNote>{notice}</InfoNote>}
      <ErrorNote error={members.error ?? act.error} />

      {!!members.data?.length && <Roles members={members.data} />}

      <TableCard title="Team" count={members.data?.length}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Role</th>
            <th>Status</th>
            <th>Last sign-in</th>
            {canManage && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {members.isLoading && <TableRowsSkeleton cols={cols} rows={4} />}
          {members.data?.length === 0 && (
            <EmptyRow cols={cols} icon={UsersRound} title="No one yet." />
          )}
          {members.data?.map((m) => (
            <tr key={m.id}>
              <td className="mc-dtable-primary">
                <Person staff id={m.id} name={name(m)} sub={m.email} />
              </td>
              <td>{ROLE_LABEL[m.role] ?? m.role_name ?? m.role}</td>
              <td>{statusOf(m)}</td>
              <td>
                {m.last_login ? (
                  dayTime(m.last_login)
                ) : (
                  <span className="ngo-hint">Never</span>
                )}
              </td>
              {canManage && (
                <td>
                  <div className="ngo-actions">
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
                          className="mc-btn-danger mc-btn-sm"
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
      </TableCard>
    </>
  );
}

const ROLE_TONE = ["main", "lime", "green"] as const;

/** How the people who can sign in split by role. */
function Roles({ members }: { members: NgoMember[] }) {
  const active = members.filter((m) => m.is_active);
  const waiting = active.filter((m) => m.invite_pending).length;
  return (
    <Card title="Who is in the team">
      <p className="ngo-lead">
        <b>{active.length}</b> can sign in
        {waiting > 0 && `, ${waiting} of them still to accept the invitation`}
      </p>
      <ShareRows
        label="Team by role"
        slices={Object.keys(ROLE_LABEL).map((role, i) => ({
          key: role,
          label: `${ROLE_LABEL[role]}s`,
          value: active.filter((m) => m.role === role).length,
          tone: ROLE_TONE[i % ROLE_TONE.length],
        }))}
      />
    </Card>
  );
}
