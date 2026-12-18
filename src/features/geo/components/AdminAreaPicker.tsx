"use client";

import { useDistricts, useProvinces } from "../hooks";
import { SelectField } from "@/shared/ui/SelectField";

export interface AreaChoice {
  admin1: number | null;
  admin2: number | null;
}

const SELECT =
  "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-600 disabled:bg-slate-50";

/**
 * Province, then an optional district. Choosing "Whole province" leaves the
 * district empty, which the API reads as the entire province.
 */
export function AdminAreaPicker({
  country,
  value,
  onChange,
  idPrefix = "area",
}: {
  country: string;
  value: AreaChoice;
  onChange: (next: AreaChoice) => void;
  idPrefix?: string;
}) {
  const provinces = useProvinces(country);
  const districts = useDistricts(country, value.admin1);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label
          htmlFor={`${idPrefix}-province`}
          className="text-sm font-medium text-slate-700"
        >
          Province
        </label>
        <SelectField
          id={`${idPrefix}-province`}
          className={SELECT}
          value={value.admin1 ?? ""}
          disabled={provinces.isLoading}
          onChange={(e) =>
            onChange({
              admin1: e.target.value ? Number(e.target.value) : null,
              admin2: null,
            })
          }
        >
          <option value="">
            {provinces.isLoading ? "Loading…" : "Choose a province"}
          </option>
          {provinces.data?.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </SelectField>
        {provinces.isError && (
          <p role="alert" className="mt-1 text-xs text-red-700">
            The provinces could not be loaded.
          </p>
        )}
      </div>
      <div>
        <label
          htmlFor={`${idPrefix}-district`}
          className="text-sm font-medium text-slate-700"
        >
          District
        </label>
        <SelectField
          id={`${idPrefix}-district`}
          className={SELECT}
          value={value.admin2 ?? ""}
          disabled={value.admin1 === null || districts.isLoading}
          onChange={(e) =>
            onChange({
              ...value,
              admin2: e.target.value ? Number(e.target.value) : null,
            })
          }
        >
          <option value="">Whole province</option>
          {districts.data?.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </SelectField>
      </div>
    </div>
  );
}
