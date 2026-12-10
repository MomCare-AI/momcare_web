"use client";

import { useState } from "react";

import { useSaveDeviceModel } from "@/features/platform-admin/devices/hooks";
import {
  VITAL_CODES,
  VITAL_LABEL,
  type DeviceModel,
  type VitalCode,
} from "@/features/platform-admin/devices/types";
import { Modal } from "@/shared/ui/Modal";

/** The rules the server states: manufacturer 2-200 with a letter, model name with a letter or digit. */
function problem(manufacturer: string, modelName: string): string | null {
  const m = manufacturer.trim();
  if (m.length < 2 || m.length > 200 || !/\p{L}/u.test(m))
    return "Enter the manufacturer (2 to 200 characters, with letters).";
  if (!/[\p{L}\p{N}]/u.test(modelName))
    return "Enter the model name (it needs a letter or a number).";
  return null;
}

/**
 * Adds a make/model to the catalogue, or edits one. It never sends
 * "clinically validated": that only comes from evidence (see the model's page).
 */
export function DeviceModelForm({
  model,
  onClose,
  onSaved,
}: {
  /** Omit to add a new one. */
  model?: DeviceModel;
  onClose: () => void;
  onSaved: (saved: DeviceModel) => void;
}) {
  const save = useSaveDeviceModel();
  const [manufacturer, setManufacturer] = useState(model?.manufacturer ?? "");
  const [modelName, setModelName] = useState(model?.model_name ?? "");
  const [vitals, setVitals] = useState<string[]>(model?.vitals_supported ?? []);
  const [notes, setNotes] = useState(model?.notes ?? "");
  const [error, setError] = useState<string | null>(null);

  const toggle = (code: string) =>
    setVitals((v) =>
      v.includes(code) ? v.filter((c) => c !== code) : [...v, code]
    );

  const submit = async () => {
    const local = problem(manufacturer, modelName);
    if (local) {
      setError(local);
      return;
    }
    setError(null);
    try {
      const saved = await save.mutateAsync({
        id: model?.id,
        input: {
          manufacturer: manufacturer.trim(),
          model_name: modelName.trim(),
          vitals_supported: vitals,
          notes: notes.trim(),
        },
      });
      onSaved(saved);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the model.");
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={model ? "Edit band model" : "Add a band model"}
      subtitle="A make and model hospitals can choose when they register a band."
    >
      <div style={{ display: "grid", gap: 14 }}>
        <div>
          <label className="mc-label" htmlFor="dm-manufacturer">
            Manufacturer
          </label>
          <input
            id="dm-manufacturer"
            className="mc-input"
            value={manufacturer}
            onChange={(e) => setManufacturer(e.target.value)}
            maxLength={200}
          />
        </div>
        <div>
          <label className="mc-label" htmlFor="dm-model">
            Model name
          </label>
          <input
            maxLength={100}
            id="dm-model"
            className="mc-input"
            value={modelName}
            onChange={(e) => setModelName(e.target.value)}
          />
        </div>
        <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
          <legend className="mc-label">What the band measures</legend>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 18px" }}>
            {VITAL_CODES.map((code: VitalCode) => (
              <label key={code} className="mc-check">
                <input
                  type="checkbox"
                  checked={vitals.includes(code)}
                  onChange={() => toggle(code)}
                />
                {VITAL_LABEL[code]}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label className="mc-label" htmlFor="dm-notes">
            Notes
          </label>
          <textarea
            id="dm-notes"
            className="mc-input"
            rows={3}
            value={notes}
            maxLength={2000}
            onChange={(e) => setNotes(e.target.value)}
          />
          <span className="mc-hint">
            For the platform team only, for example the vendor&rsquo;s current
            firmware.
          </span>
        </div>
      </div>

      {error && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          marginTop: 18,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={save.isPending}
          onClick={submit}
        >
          {save.isPending ? "Saving…" : model ? "Save changes" : "Add model"}
        </button>
      </div>
    </Modal>
  );
}
