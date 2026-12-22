"use client";

import { CalendarPlus, Pencil, Plus } from "lucide-react";

import { AdminAreaPicker } from "@/features/geo/components/AdminAreaPicker";
import { SelectField } from "@/shared/ui/SelectField";
import { useNgoMembers } from "../../account/hooks";
import { FormCard } from "../../components/blocks";
import {
  ErrorNote,
  btnGhost,
  btnPrimary,
  btnSmall,
  field,
  label,
} from "../../components/ui";
import type { CampFormValues } from "../campForm";
import { useProgrammes } from "../hooks";

/** Schedule a camp, or change one that has not been held yet. */
export function CampForm({
  isNew,
  country,
  form,
  onChange,
  saving,
  error,
  onSubmit,
  onCancel,
}: {
  isNew: boolean;
  country: string;
  form: CampFormValues;
  onChange: (form: CampFormValues) => void;
  saving: boolean;
  error: unknown;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}) {
  const members = useNgoMembers();
  const programmes = useProgrammes();
  const set = (part: Partial<CampFormValues>) => onChange({ ...form, ...part });
  const setResource = (i: number, part: { item?: string; quantity?: string }) =>
    set({
      resources: form.resources.map((r, j) =>
        j === i ? { ...r, ...part } : r
      ),
    });
  const canSubmit = form.admin1 !== null && form.starts_at && form.ends_at;

  return (
    <FormCard
      icon={isNew ? CalendarPlus : Pencil}
      title={isNew ? "Schedule a camp" : "Edit camp"}
      text="Mothers nearby see the camp in their app, with its time, place and services."
      onSubmit={onSubmit}
    >
      <label className={`${label} ngo-wide`}>
        Title
        <input
          maxLength={150}
          required
          value={form.title}
          onChange={(e) => set({ title: e.target.value })}
          className={field}
        />
      </label>
      <label className={`${label} ngo-wide`}>
        Description (optional)
        <input
          maxLength={2000}
          value={form.description}
          onChange={(e) => set({ description: e.target.value })}
          className={field}
        />
      </label>
      <label className={`${label} ngo-wide`}>
        Services offered (separate with commas)
        <input
          maxLength={1000}
          value={form.services}
          onChange={(e) => set({ services: e.target.value })}
          className={field}
        />
      </label>
      <label className={label}>
        Starts
        <input
          required
          type="datetime-local"
          value={form.starts_at}
          onChange={(e) => set({ starts_at: e.target.value })}
          className={field}
        />
      </label>
      <label className={label}>
        Ends
        <input
          required
          type="datetime-local"
          value={form.ends_at}
          onChange={(e) => set({ ends_at: e.target.value })}
          className={field}
        />
      </label>
      <div className="ngo-wide">
        <AdminAreaPicker
          country={country}
          idPrefix="camp"
          value={{ admin1: form.admin1, admin2: form.admin2 }}
          onChange={(a) => set({ admin1: a.admin1, admin2: a.admin2 })}
        />
      </div>
      <label className={`${label} ngo-wide`}>
        Address
        <input
          maxLength={255}
          required
          value={form.address}
          onChange={(e) => set({ address: e.target.value })}
          className={field}
        />
      </label>
      <label className={label}>
        Latitude (optional)
        <input
          type="number"
          step="any"
          value={form.latitude}
          onChange={(e) => set({ latitude: e.target.value })}
          className={field}
        />
      </label>
      <label className={label}>
        Longitude (optional)
        <input
          type="number"
          step="any"
          value={form.longitude}
          onChange={(e) => set({ longitude: e.target.value })}
          className={field}
        />
      </label>
      <label className={label}>
        Expected people
        <input
          type="number"
          min={0}
          value={form.expected_attendance}
          onChange={(e) => set({ expected_attendance: e.target.value })}
          className={field}
        />
      </label>
      <label className={label}>
        Program (optional)
        <SelectField
          value={form.programme}
          onChange={(e) => set({ programme: e.target.value })}
          className={field}
        >
          <option value="">None</option>
          {programmes.data
            ?.filter((p) => p.status === "active" || p.id === form.programme)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </SelectField>
      </label>

      <fieldset className="ngo-wide ngo-group">
        <legend>Who is coordinating</legend>
        <div className="ngo-checks">
          {members.data
            ?.filter((m) => m.is_active && m.role !== "ngo_field_worker")
            .map((m) => (
              <label key={m.id} className="ngo-check">
                <input
                  type="checkbox"
                  checked={form.coordinators.includes(m.id)}
                  onChange={(e) =>
                    set({
                      coordinators: e.target.checked
                        ? [...form.coordinators, m.id]
                        : form.coordinators.filter((id) => id !== m.id),
                    })
                  }
                />
                {`${m.first_name} ${m.last_name}`.trim() || m.email}
              </label>
            ))}
        </div>
      </fieldset>

      <fieldset className="ngo-wide ngo-group">
        <legend>Resources to bring</legend>
        {form.resources.map((r, i) => (
          <div key={i} className="ngo-linerow">
            <input
              maxLength={80}
              aria-label={`Resource ${i + 1}`}
              placeholder="Item"
              value={r.item}
              onChange={(e) => setResource(i, { item: e.target.value })}
              className={field}
            />
            <input
              aria-label={`Quantity ${i + 1}`}
              type="number"
              min={0}
              placeholder="How many"
              value={r.quantity}
              onChange={(e) => setResource(i, { quantity: e.target.value })}
              className={`${field} ngo-short`}
            />
            <button
              type="button"
              className={btnSmall}
              onClick={() =>
                set({ resources: form.resources.filter((_, j) => j !== i) })
              }
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          className={btnSmall}
          onClick={() =>
            set({ resources: [...form.resources, { item: "", quantity: "" }] })
          }
        >
          <Plus size={15} strokeWidth={1.9} aria-hidden />
          Add a resource
        </button>
      </fieldset>

      {!!error && (
        <div className="ngo-wide">
          <ErrorNote error={error} />
        </div>
      )}
      <div className="ngo-actions ngo-wide">
        <button
          type="submit"
          className={btnPrimary}
          disabled={saving || !canSubmit}
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <button type="button" className={btnGhost} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </FormCard>
  );
}
