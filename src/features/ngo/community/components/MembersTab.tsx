"use client";

import { useState } from "react";

import { useNgoMembers } from "../../account/hooks";
import {
  ErrorNote,
  Pill,
  btnPrimary,
  btnSmall,
  field,
} from "../../components/ui";
import { memberName } from "../constants";
import { useCommunityMembers } from "../hooks";
import type { MemberFilters, MemberStatus } from "../types";
import { MemberDrawer } from "./MemberDrawer";
import { SelectField } from "@/shared/ui/SelectField";

const STATUS: Record<MemberStatus, { label: string; tone: "green" | "slate" }> =
  {
    active: { label: "Active", tone: "green" },
    withdrawn: { label: "Consent withdrawn", tone: "slate" },
    closed: { label: "Closed", tone: "slate" },
  };

const BLANK: MemberFilters = { search: "", status: "", worker: "" };

export function MembersTab() {
  const [draft, setDraft] = useState(BLANK);
  const [applied, setApplied] = useState(BLANK);
  const [open, setOpen] = useState<string | null>(null);
  const list = useCommunityMembers(applied);
  const team = useNgoMembers();

  return (
    <>
      <p className="mt-4 text-sm text-slate-500">
        Women your field workers have registered, each with her own consent.
        They are added from the field app; here you can edit, assign and record
        a consent change.
      </p>
      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setApplied(draft);
        }}
      >
        <label className="text-sm font-medium text-slate-700">
          Search
          <input
            maxLength={100}
            value={draft.search}
            onChange={(e) => setDraft({ ...draft, search: e.target.value })}
            placeholder="Name, phone or village"
            className={`${field} mt-1`}
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Status
          <SelectField
            value={draft.status}
            onChange={(e) => setDraft({ ...draft, status: e.target.value })}
            className={`${field} mt-1`}
          >
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="withdrawn">Consent withdrawn</option>
            <option value="closed">Closed</option>
          </SelectField>
        </label>
        <label className="text-sm font-medium text-slate-700">
          Looked after by
          <SelectField
            value={draft.worker}
            onChange={(e) => setDraft({ ...draft, worker: e.target.value })}
            className={`${field} mt-1`}
          >
            <option value="">Anyone</option>
            <option value="me">Me</option>
            <option value="unassigned">Nobody yet</option>
            {team.data
              ?.filter((t) => t.is_active)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {`${t.first_name} ${t.last_name}`.trim() || t.email}
                </option>
              ))}
          </SelectField>
        </label>
        <button type="submit" className={btnPrimary}>
          Search
        </button>
      </form>

      <ErrorNote error={list.error} />

      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Area</th>
              <th className="px-4 py-3">Baby due</th>
              <th className="px-4 py-3">Looked after by</th>
              <th className="px-4 py-3">Last visit</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.isLoading && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={7}>
                  Loading…
                </td>
              </tr>
            )}
            {list.data?.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={7}>
                  No one matches.
                </td>
              </tr>
            )}
            {list.data?.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {memberName(m)}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {[m.area.village, m.area.admin2?.name]
                    .filter(Boolean)
                    .join(", ") ||
                    m.area.admin1?.name ||
                    "—"}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {m.expected_delivery_month ?? "—"}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {m.assigned_worker?.name ?? "Nobody yet"}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {m.last_visit_at
                    ? new Date(m.last_visit_at).toLocaleDateString()
                    : "Never"}
                </td>
                <td className="px-4 py-3">
                  <Pill tone={STATUS[m.status].tone}>
                    {STATUS[m.status].label}
                  </Pill>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    className={btnSmall}
                    onClick={() => setOpen(m.id)}
                    aria-label={`Open ${memberName(m)}`}
                  >
                    Open
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && <MemberDrawer id={open} onClose={() => setOpen(null)} />}
    </>
  );
}
