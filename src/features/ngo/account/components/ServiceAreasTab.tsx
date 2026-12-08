"use client";

import { useState } from "react";

import {
  AdminAreaPicker,
  type AreaChoice,
} from "@/features/geo/components/AdminAreaPicker";
import {
  ErrorNote,
  Panel,
  Pill,
  btnPrimary,
  btnSmallDanger,
} from "../../components/ui";
import {
  useAddServiceArea,
  useRemoveServiceArea,
  useServiceAreas,
} from "../hooks";

/**
 * Where the NGO works. Emergency requests and band applications reach it only
 * for these areas. Removing an area keeps it as a record, marked inactive.
 */
export function ServiceAreasTab({
  canManage,
  country,
}: {
  canManage: boolean;
  country: string;
}) {
  const areas = useServiceAreas();
  const add = useAddServiceArea();
  const remove = useRemoveServiceArea();
  const [choice, setChoice] = useState<AreaChoice>({
    admin1: null,
    admin2: null,
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (choice.admin1 === null) return;
    add.mutate(
      { country_code: country, admin1: choice.admin1, admin2: choice.admin2 },
      { onSuccess: () => setChoice({ admin1: null, admin2: null }) }
    );
  };

  return (
    <div className="mt-6 space-y-4">
      {canManage && (
        <Panel title="Add a service area">
          <form onSubmit={submit} className="space-y-3">
            <AdminAreaPicker
              country={country}
              value={choice}
              onChange={setChoice}
              idPrefix="service-area"
            />
            <ErrorNote error={add.error} />
            <button
              type="submit"
              disabled={choice.admin1 === null || add.isPending}
              className={btnPrimary}
            >
              {add.isPending ? "Adding…" : "Add area"}
            </button>
          </form>
        </Panel>
      )}

      <ErrorNote error={remove.error} />

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Area</th>
              <th className="px-4 py-3">Status</th>
              {canManage && <th className="px-4 py-3">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {areas.isLoading && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={3}>
                  Loading service areas…
                </td>
              </tr>
            )}
            {areas.data?.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={3}>
                  No service areas yet.
                </td>
              </tr>
            )}
            {areas.data?.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {a.label}
                </td>
                <td className="px-4 py-3">
                  {a.is_active ? (
                    <Pill tone="green">Active</Pill>
                  ) : (
                    <Pill tone="slate">Removed</Pill>
                  )}
                </td>
                {canManage && (
                  <td className="px-4 py-3">
                    {a.is_active && (
                      <button
                        type="button"
                        className={btnSmallDanger}
                        disabled={remove.isPending}
                        onClick={() => remove.mutate(a.id)}
                      >
                        Remove
                      </button>
                    )}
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
