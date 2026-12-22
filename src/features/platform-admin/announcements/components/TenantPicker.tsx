"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";

import {
  useApplications,
  useOrganizations,
} from "@/features/platform-admin/hooks/usePlatformAdmin";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";

type Kind = "hospital" | "ngo";

interface Query {
  isPending: boolean;
  isError: boolean;
  error: Error | null;
  data?: { results: { id: string; name: string }[] };
}

function ResultList({
  q,
  chosen,
  onPick,
}: {
  q: Query;
  chosen: string[];
  onPick: (id: string, name: string) => void;
}) {
  if (q.isPending) return <p className="mc-hint">Looking…</p>;
  if (q.isError)
    return (
      <div className="mc-alert mc-alert-error" role="alert">
        {q.error?.message ?? "The list could not be loaded."}
      </div>
    );
  const open = (q.data?.results ?? []).filter((r) => !chosen.includes(r.id));
  if (open.length === 0) return <p className="mc-hint">No more matches.</p>;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
      {open.slice(0, 8).map((r) => (
        <button
          key={r.id}
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          aria-label={`Add ${r.name}`}
          onClick={() => onPick(r.id, r.name)}
        >
          <Plus size={14} strokeWidth={2.2} aria-hidden />
          {r.name}
        </button>
      ))}
    </div>
  );
}

type ResultsProps = {
  search: string;
  chosen: string[];
  onPick: (id: string, name: string) => void;
};

function HospitalResults({ search, chosen, onPick }: ResultsProps) {
  const q = useOrganizations({
    status: "approved",
    is_active: "",
    search,
    ordering: "name",
    page: 1,
  });
  return <ResultList q={q} chosen={chosen} onPick={onPick} />;
}

function NgoResults({ search, chosen, onPick }: ResultsProps) {
  const q = useApplications({
    type: "ngo",
    group: "approved",
    search,
    page: 1,
  });
  return <ResultList q={q} chosen={chosen} onPick={onPick} />;
}

/**
 * Picks the hospitals or NGOs an announcement is limited to. Leaving it empty
 * means every one. Only approved hospitals and verified NGOs are offered.
 */
export function TenantPicker({
  kind,
  ids,
  names,
  onChange,
}: {
  kind: Kind;
  ids: string[];
  names: Record<string, string>;
  onChange: (ids: string[], names: Record<string, string>) => void;
}) {
  const [search, setSearch] = useState("");
  const debounced = useDebouncedValue(search, 250);
  const noun = kind === "hospital" ? "hospital" : "NGO";
  const Results = kind === "hospital" ? HospitalResults : NgoResults;

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {ids.length === 0 ? (
          <span className="mc-hint" style={{ margin: 0 }}>
            Every {noun}
          </span>
        ) : (
          ids.map((id) => (
            <button
              key={id}
              type="button"
              className="mc-badge mc-badge-info mc-badge-button"
              aria-label={`Remove ${names[id] ?? `a ${noun} chosen earlier`}`}
              onClick={() =>
                onChange(
                  ids.filter((x) => x !== id),
                  names
                )
              }
            >
              {names[id] ?? `A ${noun} chosen earlier`}
              <X size={13} strokeWidth={2.4} aria-hidden />
            </button>
          ))
        )}
      </div>
      <input
        maxLength={100}
        type="search"
        className="mc-input"
        style={{ marginTop: 8, maxWidth: 320 }}
        placeholder={`Search for a ${noun} to limit it to`}
        aria-label={`Search ${noun}s`}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {debounced.trim() && (
        <Results
          search={debounced}
          chosen={ids}
          onPick={(id, name) =>
            onChange([...ids, id], { ...names, [id]: name })
          }
        />
      )}
    </div>
  );
}
