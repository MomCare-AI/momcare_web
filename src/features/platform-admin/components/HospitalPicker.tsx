"use client";

import { useState } from "react";

import { useOrganizations } from "@/features/platform-admin/hooks/usePlatformAdmin";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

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
  const { data, isPending, isError, error } = useOrganizations({
    status: "",
    is_active: "",
    search: debounced,
    ordering: "name",
    page: 1,
  });

  return (
    <div>
      <input
        maxLength={100}
        type="search"
        className="mc-input"
        style={{ maxWidth: 360 }}
        placeholder="Search for a hospital"
        aria-label="Search hospitals"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {isPending ? (
        <div className="mc-rows" style={{ marginTop: 12 }}>
          <RowSkeleton count={3} variant="plain" />
        </div>
      ) : isError ? (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {error?.message ?? "The hospitals could not be loaded."}
        </div>
      ) : data.results.length === 0 ? (
        <EmptyState title="No hospitals match" text={emptyText} />
      ) : (
        <div className="mc-rows" style={{ marginTop: 12 }}>
          {data.results.map((o) => (
            <button
              key={o.id}
              type="button"
              className="mc-row"
              style={{
                textAlign: "left",
                width: "100%",
                background: "none",
                border: "none",
              }}
              aria-label={`Choose ${o.name}`}
              onClick={() => onPick({ id: o.id, name: o.name })}
            >
              <div className="mc-row-main">
                <div className="mc-row-title">{o.name}</div>
                <div className="mc-row-meta">
                  {[o.city, o.state].filter(Boolean).join(", ")} ·{" "}
                  {o.status_display}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
