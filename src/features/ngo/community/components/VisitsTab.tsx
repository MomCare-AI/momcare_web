"use client";

import { Fragment, useState } from "react";

import { useNgoMembers } from "../../account/hooks";
import { ErrorNote, Pill, btnSmall, field } from "../../components/ui";
import { memberName } from "../constants";
import { useChecklists, useCommunityMembers, useHomeVisits } from "../hooks";
import type { Checklist, HomeVisit, VisitFilters } from "../types";
import { SelectField } from "@/shared/ui/SelectField";

const BLANK: VisitFilters = {
  from: "",
  to: "",
  worker: "",
  dangerSigns: false,
  farFromHome: false,
};

function answerText(v: unknown): string {
  if (v === true) return "Yes";
  if (v === false) return "No";
  return String(v);
}

function VisitDetail({
  visit,
  checklist,
}: {
  visit: HomeVisit;
  checklist: Checklist | undefined;
}) {
  const labels = new Map(checklist?.items.map((i) => [i.code, i.label]));
  const answers = Object.entries(visit.answers);
  return (
    <div className="space-y-3 text-sm">
      {visit.danger_signs.length > 0 && (
        <div>
          <p className="font-medium text-slate-900">Danger signs found</p>
          <ul className="mt-1 list-inside list-disc text-slate-700">
            {visit.danger_signs.map((s) => (
              <li key={s.code}>
                {s.label} ({s.severity})
              </li>
            ))}
          </ul>
          <p className="mt-1 text-slate-600">{visit.advice.en}</p>
        </div>
      )}
      <p className="text-slate-600">
        Check-in:{" "}
        {visit.checkin.method === "none"
          ? "none recorded"
          : `${visit.checkin.method}${
              visit.checkin.distance_from_home_m !== null
                ? `, ${visit.checkin.distance_from_home_m} m from her home`
                : ""
            }`}
        {visit.checkin.far_from_home && " (far from her home)"}
      </p>
      {answers.length > 0 && (
        <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {answers.map(([code, value]) => (
            <div key={code} className="flex justify-between gap-3">
              <dt className="text-slate-500">{labels.get(code) ?? code}</dt>
              <dd className="font-medium text-slate-900">
                {answerText(value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {visit.screenings.map((s) => (
        <div key={s.id} className="rounded-xl bg-white p-3">
          <p className="font-medium text-slate-900">
            Screening
            {s.level ? ` · ${s.level}` : ""}
          </p>
          <p className="text-slate-600">
            {Object.entries(s.values)
              .filter(([, n]) => n !== null)
              .map(([k, n]) => `${k.replace(/_/g, " ")} ${n}`)
              .join(" · ") || "No values"}
          </p>
          {s.suggested_referral && (
            <p className="text-slate-600">{s.suggested_referral.text}</p>
          )}
          <p className="mt-1 text-xs text-slate-500">
            Measured by your team. It is not a diagnosis; measure again at a
            hospital.
          </p>
        </div>
      ))}
      {visit.notes && <p className="text-slate-700">Notes: {visit.notes}</p>}
      {visit.referral_ids.length > 0 && (
        <p className="text-slate-600">
          {visit.referral_ids.length} referral
          {visit.referral_ids.length === 1 ? "" : "s"} sent from this visit.
        </p>
      )}
    </div>
  );
}

export function VisitsTab() {
  const [draft, setDraft] = useState(BLANK);
  const [applied, setApplied] = useState(BLANK);
  const [open, setOpen] = useState<string | null>(null);
  const visits = useHomeVisits(applied);
  const members = useCommunityMembers({ search: "", status: "", worker: "" });
  const checklists = useChecklists();
  const team = useNgoMembers();
  const nameOf = new Map(members.data?.map((m) => [m.id, memberName(m)]));
  const checklistOf = new Map(checklists.data?.map((c) => [c.id, c]));

  return (
    <>
      <p className="mt-4 text-sm text-slate-500">
        Visits your field workers recorded. They cannot be changed afterwards.
      </p>
      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setApplied(draft);
        }}
      >
        <label className="text-sm font-medium text-slate-700">
          From
          <input
            type="date"
            value={draft.from}
            onChange={(e) => setDraft({ ...draft, from: e.target.value })}
            className={`${field} mt-1`}
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          To
          <input
            type="date"
            value={draft.to}
            onChange={(e) => setDraft({ ...draft, to: e.target.value })}
            className={`${field} mt-1`}
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Visited by
          <SelectField
            value={draft.worker}
            onChange={(e) => setDraft({ ...draft, worker: e.target.value })}
            className={`${field} mt-1`}
          >
            <option value="">Anyone</option>
            {team.data?.map((t) => (
              <option key={t.id} value={t.id}>
                {`${t.first_name} ${t.last_name}`.trim() || t.email}
              </option>
            ))}
          </SelectField>
        </label>
        <label className="flex items-center gap-2 pb-2.5 text-sm text-slate-700">
          <input
            type="checkbox"
            className="h-4 w-4 accent-teal-600"
            checked={draft.dangerSigns}
            onChange={(e) =>
              setDraft({ ...draft, dangerSigns: e.target.checked })
            }
          />
          With a danger sign
        </label>
        <label className="flex items-center gap-2 pb-2.5 text-sm text-slate-700">
          <input
            type="checkbox"
            className="h-4 w-4 accent-teal-600"
            checked={draft.farFromHome}
            onChange={(e) =>
              setDraft({ ...draft, farFromHome: e.target.checked })
            }
          />
          Checked in far from her home
        </label>
        <button type="submit" className={btnSmall}>
          Apply
        </button>
      </form>

      <ErrorNote error={visits.error} />

      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Woman</th>
              <th className="px-4 py-3">Visited by</th>
              <th className="px-4 py-3">Checklist</th>
              <th className="px-4 py-3">Findings</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visits.isLoading && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={6}>
                  Loading…
                </td>
              </tr>
            )}
            {visits.data?.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={6}>
                  No visits match.
                </td>
              </tr>
            )}
            {visits.data?.map((v) => (
              <Fragment key={v.id}>
                <tr className="align-top">
                  <td className="px-4 py-3 text-slate-600">
                    {new Date(v.visited_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {v.deidentified
                      ? "Details removed"
                      : (nameOf.get(v.member_id) ?? "Unknown")}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{v.worker.name}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {v.checklist
                      ? `${v.checklist.name} v${v.checklist.version}`
                      : "None"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {v.danger_signs.length > 0 && (
                        <Pill
                          tone={
                            v.danger_severity === "emergency" ? "red" : "amber"
                          }
                        >
                          {v.danger_signs.length} danger sign
                          {v.danger_signs.length === 1 ? "" : "s"}
                        </Pill>
                      )}
                      {v.checkin.far_from_home && (
                        <Pill tone="amber">Far from home</Pill>
                      )}
                      {v.danger_signs.length === 0 &&
                        !v.checkin.far_from_home && (
                          <span className="text-slate-500">None</span>
                        )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      className={btnSmall}
                      aria-expanded={open === v.id}
                      onClick={() => setOpen(open === v.id ? null : v.id)}
                    >
                      {open === v.id ? "Hide" : "Details"}
                    </button>
                  </td>
                </tr>
                {open === v.id && (
                  <tr className="bg-slate-50">
                    <td className="px-4 py-4" colSpan={6}>
                      <VisitDetail
                        visit={v}
                        checklist={
                          v.checklist
                            ? checklistOf.get(v.checklist.id)
                            : undefined
                        }
                      />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
