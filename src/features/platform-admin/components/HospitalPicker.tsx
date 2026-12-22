"use client";

import { useState } from "react";
import { ArrowRight, Building2 } from "lucide-react";

import { useOrganizations } from "@/features/platform-admin/hooks/usePlatformAdmin";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";

import {
  LoadError,
  Nothing,
  OrgDot,
  RowsWait,
  SearchBox,
  Who,
} from "../ui/parts";
import s from "./picker.module.css";

/** Approved and suspended hospitals, searched by name: the hospitals a switch or a subscription can belong to. */
export function HospitalPicker({
  onPick,
  emptyText = "Only approved or suspended hospitals can be chosen.",
}: {
  onPick: (hospital: { id: string; name: string }) => void;
  emptyText?: string;
}) {
  const [search, setSearch] = useState("");
  const debounced = useDebouncedValue(search, 250);
  const { data, isPending, isError, error, refetch } = useOrganizations({
    status: "",
    is_active: "",
    search: debounced,
    ordering: "name",
    page: 1,
  });

  return (
    <div className={s.picker}>
      <SearchBox
        label="Search hospitals"
        placeholder="Search for a hospital"
        value={search}
        onChange={setSearch}
      />
      {isPending ? (
        <RowsWait count={3} />
      ) : isError ? (
        <LoadError
          title="Could not load the hospitals"
          message={error?.message}
          onRetry={() => void refetch()}
        />
      ) : data.results.length === 0 ? (
        <Nothing Icon={Building2} title="No hospitals match" text={emptyText} />
      ) : (
        <ul className={s.list} aria-label="Hospitals">
          {data.results.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                aria-label={`Choose ${o.name}`}
                onClick={() => onPick({ id: o.id, name: o.name })}
              >
                <Who
                  picture={<OrgDot type="hospital" />}
                  name={o.name}
                  sub={[
                    [o.city, o.state].filter(Boolean).join(", "),
                    o.status_display,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                />
                <ArrowRight size={18} strokeWidth={1.9} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
