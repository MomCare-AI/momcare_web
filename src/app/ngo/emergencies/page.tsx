"use client";

import { useState } from "react";

import { EmergencyDrawer } from "@/features/ngo/emergencies/components/EmergencyDrawer";
import { useCases } from "@/features/ngo/emergencies/hooks";
import type { CaseView, NgoCase } from "@/features/ngo/emergencies/types";
import {
  ErrorNote,
  PageHeader,
  Pill,
  Tabs,
} from "@/features/ngo/components/ui";

const TABS: { id: CaseView; label: string }[] = [
  { id: "incoming", label: "Waiting for an answer" },
  { id: "mine", label: "Our cases" },
];

function waited(from: string | null): string {
  if (!from) return "—";
  const minutes = Math.max(
    0,
    Math.round((Date.now() - Date.parse(from)) / 60000)
  );
  return minutes < 1 ? "just now" : `${minutes} min ago`;
}

function Row({ c, onOpen }: { c: NgoCase; onOpen: () => void }) {
  return (
    <tr onClick={onOpen} className="cursor-pointer hover:bg-slate-50">
      <td className="px-4 py-3">
        <Pill tone={c.severity === "critical" ? "red" : "amber"}>
          {c.severity_label}
        </Pill>
      </td>
      <td className="px-4 py-3 text-slate-900">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
          }}
          className="rounded text-left font-medium hover:text-teal-700"
        >
          {c.area.label ?? "Area not given"}
        </button>
      </td>
      <td className="px-4 py-3 text-slate-600">{c.status_label}</td>
      <td className="px-4 py-3 text-slate-600">
        {c.destination_hospital?.name ?? "—"}
      </td>
      <td className="px-4 py-3 text-slate-600">
        {waited(c.timings.requested_at)}
      </td>
    </tr>
  );
}

export default function NgoEmergenciesPage() {
  const [view, setView] = useState<CaseView>("incoming");
  const [openOnly, setOpenOnly] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const cases = useCases(view, openOnly);

  return (
    <>
      <PageHeader
        title="Emergencies"
        subtitle="Requests from mothers and hospitals in your service areas. The first NGO to accept takes the case."
      />
      <Tabs tabs={TABS} active={view} onChange={setView} />

      {view === "mine" && (
        <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={openOnly}
            onChange={(e) => setOpenOnly(e.target.checked)}
            className="h-4 w-4 accent-teal-600"
          />
          Open cases only
        </label>
      )}

      <ErrorNote error={cases.error} />

      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Urgency</th>
              <th className="px-4 py-3">Area</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Hospital</th>
              <th className="px-4 py-3">Requested</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cases.isLoading && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={5}>
                  Loading…
                </td>
              </tr>
            )}
            {cases.data?.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={5}>
                  {view === "incoming"
                    ? "No requests are waiting."
                    : "No cases to show."}
                </td>
              </tr>
            )}
            {cases.data?.map((c) => (
              <Row key={c.id} c={c} onOpen={() => setSelected(c.id)} />
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-400">
        This list refreshes every 15 seconds.
      </p>

      {selected && (
        <EmergencyDrawer
          key={selected}
          id={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
