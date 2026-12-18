"use client";

import { useState } from "react";

import { useNgoApplications } from "@/features/ngo/hooks/useNgoBands";
import {
  ErrorNote,
  PageHeader,
  Panel,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  btnSmallDanger,
  field,
  filterField,
} from "@/features/ngo/components/ui";
import {
  useBeneficiaries,
  useBeneficiaryMutations,
  useProgrammes,
} from "@/features/ngo/outreach/hooks";
import { SelectField } from "@/shared/ui/SelectField";

const ELIGIBILITY = [
  { value: "eligible", label: "Eligible" },
  { value: "under_review", label: "Under review" },
  { value: "not_eligible", label: "Not eligible" },
];

export default function NgoBeneficiariesPage() {
  const [programme, setProgramme] = useState("");
  const [activeOnly, setActiveOnly] = useState(true);
  const list = useBeneficiaries(programme, activeOnly);
  const programmes = useProgrammes();
  const applications = useNgoApplications();
  const { enrol, exit } = useBeneficiaryMutations();
  const [enrolling, setEnrolling] = useState(false);
  const [form, setForm] = useState({
    programme: "",
    band_application: "",
    eligibility: "eligible",
    eligibility_notes: "",
  });
  const [leaving, setLeaving] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const activeProgrammes =
    programmes.data?.filter((p) => p.status === "active") ?? [];
  // Only an approved application can be enrolled; the server checks her consent.
  const approved =
    applications.data?.filter((a) => a.status === "approved") ?? [];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    enrol.mutate(form, {
      onSuccess: () => {
        setEnrolling(false);
        setForm({
          programme: "",
          band_application: "",
          eligibility: "eligible",
          eligibility_notes: "",
        });
      },
    });
  };

  return (
    <>
      <PageHeader
        title="Beneficiaries"
        subtitle="Mothers enrolled in your programs. A name and area appear only while she agrees to share them with you. No health information is shown here."
        action={
          !enrolling ? (
            <button
              type="button"
              className={btnPrimary}
              onClick={() => setEnrolling(true)}
            >
              Enrol a mother
            </button>
          ) : undefined
        }
      />

      {enrolling && (
        <div className="mt-6">
          <Panel title="Enrol a mother">
            <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">
                Program
                <SelectField
                  required
                  value={form.programme}
                  onChange={(e) =>
                    setForm({ ...form, programme: e.target.value })
                  }
                  className={`${field} mt-1`}
                >
                  <option value="">Choose a program</option>
                  {activeProgrammes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </SelectField>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Approved band application
                <SelectField
                  required
                  value={form.band_application}
                  onChange={(e) =>
                    setForm({ ...form, band_application: e.target.value })
                  }
                  className={`${field} mt-1`}
                >
                  <option value="">Choose an application</option>
                  {approved.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.applicantName} — {a.area}
                    </option>
                  ))}
                </SelectField>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Eligibility
                <SelectField
                  value={form.eligibility}
                  onChange={(e) =>
                    setForm({ ...form, eligibility: e.target.value })
                  }
                  className={`${field} mt-1`}
                >
                  {ELIGIBILITY.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </SelectField>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Notes (optional)
                <input
                  maxLength={500}
                  value={form.eligibility_notes}
                  onChange={(e) =>
                    setForm({ ...form, eligibility_notes: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
              </label>
              <div className="sm:col-span-2">
                <ErrorNote error={enrol.error} />
                <div className="mt-3 flex gap-2">
                  <button
                    type="submit"
                    className={btnPrimary}
                    disabled={enrol.isPending}
                  >
                    {enrol.isPending ? "Enrolling…" : "Enrol"}
                  </button>
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => setEnrolling(false)}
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
          aria-label="Filter by program"
          value={programme}
          onChange={(e) => setProgramme(e.target.value)}
          className={filterField}
        >
          <option value="">All programs</option>
          {programmes.data?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </SelectField>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={activeOnly}
            onChange={(e) => setActiveOnly(e.target.checked)}
            className="h-4 w-4 accent-teal-600"
          />
          Still enrolled only
        </label>
      </div>

      <ErrorNote error={list.error ?? exit.error} />

      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Mother</th>
              <th className="px-4 py-3">Area</th>
              <th className="px-4 py-3">Program</th>
              <th className="px-4 py-3">Band</th>
              <th className="px-4 py-3">Eligibility</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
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
                  No one is enrolled yet.
                </td>
              </tr>
            )}
            {list.data?.map((b) => (
              <tr key={b.id} className="align-top">
                <td className="px-4 py-3 font-medium text-slate-900">
                  {b.consent_active
                    ? b.name
                    : "Name withheld (consent withdrawn)"}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {b.area?.label ?? "—"}
                </td>
                <td className="px-4 py-3 text-slate-600">{b.programme.name}</td>
                <td className="px-4 py-3 text-slate-600">
                  {b.band_serial ?? "—"}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {b.eligibility_label}
                </td>
                <td className="px-4 py-3">
                  {b.is_active ? (
                    <Pill tone="green">Enrolled</Pill>
                  ) : (
                    <Pill tone="slate">Left</Pill>
                  )}
                </td>
                <td className="px-4 py-3">
                  {b.is_active &&
                    (leaving === b.id ? (
                      <form
                        className="flex flex-col gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          exit.mutate(
                            { id: b.id, reason },
                            {
                              onSuccess: () => {
                                setLeaving(null);
                                setReason("");
                              },
                            }
                          );
                        }}
                      >
                        <label className="text-xs font-medium text-slate-700">
                          Why is she leaving? (optional)
                          <input
                            maxLength={500}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className={`${field} mt-1 py-1.5 text-xs`}
                          />
                        </label>
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            className={btnSmallDanger}
                            disabled={exit.isPending}
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            className={btnSmall}
                            onClick={() => setLeaving(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        className={btnSmallDanger}
                        onClick={() => {
                          setLeaving(b.id);
                          setReason("");
                        }}
                      >
                        Remove from program
                      </button>
                    ))}
                  {!b.is_active && b.exit_reason && (
                    <span className="text-xs text-slate-500">
                      {b.exit_reason}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
