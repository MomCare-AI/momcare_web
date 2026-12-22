"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";

import { Modal } from "@/shared/ui/Modal";
import { Select } from "@/shared/ui/Select";
import {
  choicesOf,
  CONDITIONS,
  describeRule,
  FILTER_FIELDS,
  type FilterCondition,
  type FilterField,
  type FilterRule,
} from "../listFilters";
import type { PatientListItem } from "../types";

interface Props {
  open: boolean;
  onClose: () => void;
  /** The list being filtered: its own values fill the pickers. */
  patients: PatientListItem[];
  activeFilters: FilterRule[];
  onApply: (rules: FilterRule[]) => void;
}

/** Builds filters one at a time; a patient has to match all of them. */
export function PatientAdvanceFilterModal({
  open,
  onClose,
  patients,
  activeFilters,
  onApply,
}: Props) {
  const [draft, setDraft] = useState<FilterRule[]>(activeFilters);
  const [field, setField] = useState<FilterField | "">("");
  const [condition, setCondition] = useState<FilterCondition>("contains");
  const [value, setValue] = useState("");

  const reset = () => {
    setField("");
    setValue("");
  };

  // Re-sync the draft from the live filters every time the modal opens —
  // adjusted during render (React's documented alternative to an effect for
  // "reset state when a prop changes").
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDraft(activeFilters);
      reset();
    }
  }

  const kind = field ? FILTER_FIELDS[field].kind : null;
  const ready = Boolean(field && value.trim());
  const pending = (): FilterRule[] =>
    field && value.trim()
      ? [{ id: crypto.randomUUID(), field, condition, value: value.trim() }]
      : [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Advanced filters"
      subtitle="Patients must match every filter you add."
    >
      <div className="mc-formgrid">
        <div className="mc-field-wide">
          <label className="mc-label" htmlFor="filter-field">
            Filter by
          </label>
          <Select
            id="filter-field"
            aria-label="Filter by"
            value={field}
            onChange={(next) => {
              const chosen = next as FilterField;
              setField(chosen);
              setCondition(CONDITIONS[FILTER_FIELDS[chosen].kind][0].value);
              setValue("");
            }}
            placeholder="Choose a field"
            options={(Object.keys(FILTER_FIELDS) as FilterField[]).map((f) => ({
              value: f,
              label: FILTER_FIELDS[f].label,
            }))}
          />
        </div>
        {field && kind && (
          <>
            <div>
              <label className="mc-label" htmlFor="filter-condition">
                Condition
              </label>
              <Select
                id="filter-condition"
                aria-label="Condition"
                value={condition}
                onChange={(v) => setCondition(v as FilterCondition)}
                placeholder="Choose a condition"
                options={CONDITIONS[kind]}
              />
            </div>
            <div>
              <label className="mc-label" htmlFor="filter-value">
                {FILTER_FIELDS[field].unit
                  ? `Number of ${FILTER_FIELDS[field].unit}`
                  : "Value"}
              </label>
              {kind === "choice" ? (
                <Select
                  id="filter-value"
                  aria-label="Value"
                  value={value}
                  onChange={setValue}
                  placeholder="Choose a value"
                  options={choicesOf(field, patients).map((v) => ({
                    value: v,
                    label: v,
                  }))}
                />
              ) : (
                <input
                  id="filter-value"
                  className="mc-input"
                  maxLength={100}
                  type={kind === "number" ? "number" : "text"}
                  min={kind === "number" ? 0 : undefined}
                  inputMode={kind === "number" ? "numeric" : undefined}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                />
              )}
            </div>
          </>
        )}
      </div>

      <button
        type="button"
        className="mc-btn-ghost mc-btn-sm"
        style={{ marginTop: 14 }}
        disabled={!ready}
        onClick={() => {
          setDraft((d) => [...d, ...pending()]);
          reset();
        }}
      >
        <Plus size={16} strokeWidth={1.9} aria-hidden />
        Add another
      </button>

      {draft.length > 0 && (
        <ul className="mc-filter-list" aria-label="Filters added">
          {draft.map((rule) => (
            <li key={rule.id}>
              {describeRule(rule)}
              <button
                type="button"
                aria-label={`Remove filter: ${describeRule(rule)}`}
                onClick={() =>
                  setDraft((d) => d.filter((r) => r.id !== rule.id))
                }
              >
                <X size={16} strokeWidth={2} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mc-modal-foot">
        <button
          type="button"
          className="mc-btn-ghost"
          disabled={draft.length === 0 && !ready}
          onClick={() => {
            setDraft([]);
            reset();
          }}
        >
          Clear all
        </button>
        <button
          type="button"
          className="mc-btn"
          onClick={() => {
            // A filter filled in but not added yet is meant to count too.
            onApply([...draft, ...pending()]);
            onClose();
          }}
        >
          Show patients
        </button>
      </div>
    </Modal>
  );
}
