"use client";

import { useState } from "react";

import { useUpdatePatient } from "@/features/patients/hooks/usePatients";
import type { PatientDetail } from "@/features/patients/types";
import { useSecondaryProviders } from "@/features/secondary-providers/hooks/useSecondaryProviders";
import { SelectField } from "@/shared/ui/SelectField";

/**
 * The referring clinician outside this hospital, if any — a patient-level
 * fact (not tied to any one pregnancy), so it is its own card under the
 * Care Team, shown whether or not a pregnancy is open.
 */
export function SecondaryProviderEditor({
  patient,
  canWrite,
}: {
  patient: PatientDetail;
  canWrite: boolean;
}) {
  const { data } = useSecondaryProviders();
  const providers = data?.results ?? [];
  const [value, setValue] = useState(patient.secondary_provider ?? "");
  const [saved, setSaved] = useState(false);
  const update = useUpdatePatient(patient.id);

  const dirty = value !== (patient.secondary_provider ?? "");

  const save = () => {
    setSaved(false);
    update.mutate(
      { secondary_provider: value || null },
      { onSuccess: () => setSaved(true) }
    );
  };

  return (
    <section className="mc-card" style={{ marginTop: 18 }}>
      <div className="mc-card-head">
        <div>
          <div className="mc-card-title">Secondary provider</div>
          <div className="mc-card-sub">
            An external clinician she also sees — a referring doctor or a
            specialist elsewhere.
          </div>
        </div>
      </div>
      <div className="mc-card-body">
        <label className="mc-label" htmlFor="secondary-provider">
          Secondary provider
        </label>
        <SelectField
          id="secondary-provider"
          className="mc-input"
          value={value}
          disabled={!canWrite}
          onChange={(e) => setValue(e.target.value)}
        >
          <option value="">None</option>
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.affiliation && ` · ${p.affiliation}`}
            </option>
          ))}
        </SelectField>

        {update.isError && (
          <p className="mc-alert mc-alert-error" style={{ marginTop: 12 }}>
            {update.error instanceof Error
              ? update.error.message
              : "Could not save this."}
          </p>
        )}
        {saved && !update.isPending && !dirty && (
          <p className="mc-alert mc-alert-success" style={{ marginTop: 12 }}>
            Saved.
          </p>
        )}

        {canWrite && (
          <button
            type="button"
            className="mc-btn mc-btn-sm"
            style={{ marginTop: 14 }}
            disabled={!dirty || update.isPending}
            onClick={save}
          >
            {update.isPending ? "Saving…" : "Save"}
          </button>
        )}
      </div>
    </section>
  );
}
