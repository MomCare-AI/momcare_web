"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { PatientSearch } from "@/features/patients/components/PatientSearch";
import { useStaffList } from "@/features/staff/hooks/useStaff";
import { Modal } from "@/shared/ui/Modal";

import { useCreateHandover, usePrefill, useUpdateHandover } from "../hooks";
import type { Handover } from "../types";
import {
  MAX_HANDOVER_ITEMS,
  SBAR_MAX,
  WHY_LABEL,
  buildHandoverChanges,
  buildHandoverInput,
  emptyHandoverForm,
  emptyItem,
  handoverFormFrom,
  handoverProblem,
  mergePrefill,
  type HandoverForm,
  type HandoverItemForm,
} from "../words";

const PARTS: {
  key: "situation" | "background" | "assessment" | "recommendation";
  label: string;
}[] = [
  { key: "situation", label: "Situation" },
  { key: "background", label: "Background" },
  { key: "assessment", label: "Assessment" },
  { key: "recommendation", label: "Recommendation" },
];

/**
 * Write a shift handover, patient by patient, in the SBAR order (situation, background, assessment,
 * recommendation). The record can suggest who belongs on it and pre-write what it already knows; nothing
 * is final until the author submits it from the handover itself.
 */
export function HandoverEditorModal({
  handover,
  myStaffId,
  hospitalZone,
  onClose,
  onSaved,
}: {
  /** Given when changing a draft. */
  handover?: Handover;
  myStaffId: string | null;
  hospitalZone: string | null;
  onClose: () => void;
  onSaved: (h: Handover) => void;
}) {
  const creating = !handover;
  const locations = useLocations();
  const staff = useStaffList();
  const create = useCreateHandover();
  const update = useUpdateHandover();
  const prefill = usePrefill();
  const branches = (locations.data?.results ?? []).filter((l) => l.is_active);
  const zoneOf = (id: string) =>
    (locations.data?.results ?? []).find((l) => l.id === id)?.timezone ||
    hospitalZone;
  const [f, setF] = useState<HandoverForm>(() =>
    handover
      ? handoverFormFrom(handover, zoneOf(handover.location?.id ?? ""))
      : emptyHandoverForm(
          hospitalZone,
          branches.length === 1 ? branches[0].id : ""
        )
  );
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);
  const [suggested, setSuggested] = useState<{
    rule: string;
    truncated: boolean;
    none: boolean;
  } | null>(null);
  const [addKey, setAddKey] = useState(0);
  const zone = zoneOf(f.locationId) ?? hospitalZone;
  const busy = create.isPending || update.isPending;
  const set = <K extends keyof HandoverForm>(k: K, v: HandoverForm[K]) =>
    setF((p) => ({ ...p, [k]: v }));
  const setItem = (patientId: string, patch: Partial<HandoverItemForm>) =>
    setF((p) => ({
      ...p,
      items: p.items.map((i) =>
        i.patientId === patientId ? { ...i, ...patch } : i
      ),
    }));
  const recipients = (staff.data ?? []).filter(
    (s) => s.is_active && s.is_user_active && s.id !== myStaffId
  );

  const suggest = () => {
    setRefused([]);
    prefill.mutate(f.locationId, {
      onSuccess: (r) => {
        setF((p) => ({ ...p, items: mergePrefill(p.items, r.items) }));
        setSuggested({
          rule: r.rule,
          truncated: r.truncated,
          none: r.items.length === 0,
        });
      },
      onError: (e) =>
        setRefused(refusalMessages(e, "Could not read the record.")),
    });
  };

  const submit = () => {
    setRefused([]);
    const p = handoverProblem(f, zone, { creating });
    setProblem(p);
    if (p) return;
    const fail = (e: unknown) =>
      setRefused(refusalMessages(e, "Could not save this handover."));
    if (handover) {
      const changes = buildHandoverChanges(f, handover, zone);
      if (Object.keys(changes).length === 0) return onClose();
      update.mutate(
        { id: handover.id, changes },
        { onSuccess: (h) => onSaved(h as Handover), onError: fail }
      );
    } else {
      create.mutate(buildHandoverInput(f, zone), {
        onSuccess: (h) => onSaved(h as Handover),
        onError: fail,
      });
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={creating ? "Write a handover" : "Change this handover"}
      subtitle="Tell the next shift who needs them and why. It stays a draft you can change until you submit it."
    >
      <div className="mc-grid-even">
        {creating ? (
          <div>
            <label className="mc-label" htmlFor="ho-location">
              Branch <span className="mc-req">*</span>
            </label>
            <select
              id="ho-location"
              className="mc-input"
              value={f.locationId}
              onChange={(e) => set("locationId", e.target.value)}
            >
              <option value="">Choose a branch</option>
              {branches.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <span className="mc-label">Branch</span>
            <p style={{ margin: 0 }}>{handover?.location?.name ?? "—"}</p>
          </div>
        )}
        <div>
          <label className="mc-label" htmlFor="ho-to">
            Hand over to
          </label>
          <select
            id="ho-to"
            className="mc-input"
            value={f.toStaff}
            onChange={(e) => set("toStaff", e.target.value)}
          >
            <option value="">Whoever takes the next shift</option>
            {recipients.map((s) => (
              <option key={s.id} value={s.id}>
                {s.full_name} ({s.role_name})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mc-label" htmlFor="ho-start">
            Shift started <span className="mc-req">*</span>
          </label>
          <input
            id="ho-start"
            type="datetime-local"
            className="mc-input"
            value={f.shiftStart}
            onChange={(e) => set("shiftStart", e.target.value)}
          />
        </div>
        <div>
          <label className="mc-label" htmlFor="ho-end">
            Shift ended <span className="mc-req">*</span>
          </label>
          <input
            id="ho-end"
            type="datetime-local"
            className="mc-input"
            value={f.shiftEnd}
            onChange={(e) => set("shiftEnd", e.target.value)}
          />
          <p className="mc-hint">Clock: {zone ?? "this device"}</p>
        </div>
      </div>

      <div style={{ marginTop: 12 }}>
        <label className="mc-label" htmlFor="ho-note">
          A word for the whole shift
        </label>
        <textarea
          id="ho-note"
          className="mc-input"
          rows={2}
          maxLength={SBAR_MAX}
          value={f.note}
          onChange={(e) => set("note", e.target.value)}
        />
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          margin: "18px 0 6px",
        }}
      >
        <h3 className="mc-card-title" style={{ margin: 0 }}>
          Patients ({f.items.length})
        </h3>
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          onClick={suggest}
          disabled={!f.locationId || prefill.isPending}
          title={f.locationId ? undefined : "Choose the branch first"}
        >
          {prefill.isPending ? "Reading the record…" : "Fill from the record"}
        </button>
      </div>
      {suggested && (
        <p className="mc-hint" role="status">
          {suggested.none
            ? "Nobody at this branch needs the next shift's attention right now. "
            : ""}
          {suggested.rule}
          {suggested.truncated
            ? ` More patients qualified than a handover can hold (${MAX_HANDOVER_ITEMS}): the sickest are listed first.`
            : ""}
        </p>
      )}

      {f.items.map((item) => (
        <section
          key={item.patientId}
          role="group"
          aria-label={`Handover for ${item.patientName}`}
          className="mc-row"
          style={{ display: "block", marginBottom: 10 }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 8,
              alignItems: "center",
            }}
          >
            <div>
              <strong>{item.patientName}</strong>
              {item.mrn ? (
                <span className="mc-hint"> · MRN {item.mrn}</span>
              ) : null}{" "}
              {item.why.map((w) => (
                <span
                  key={w}
                  className="mc-badge mc-badge-medium"
                  style={{ marginRight: 4 }}
                >
                  {WHY_LABEL[w]}
                </span>
              ))}
            </div>
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              onClick={() =>
                setF((p) => ({
                  ...p,
                  items: p.items.filter((i) => i.patientId !== item.patientId),
                }))
              }
            >
              Take off the list
            </button>
          </div>
          {PARTS.map((part) => (
            <div key={part.key} style={{ marginTop: 8 }}>
              <label
                className="mc-label"
                htmlFor={`ho-${item.patientId}-${part.key}`}
              >
                {part.label}
              </label>
              <textarea
                id={`ho-${item.patientId}-${part.key}`}
                className="mc-input"
                rows={2}
                maxLength={SBAR_MAX}
                value={item[part.key]}
                onChange={(e) =>
                  setItem(item.patientId, { [part.key]: e.target.value })
                }
              />
            </div>
          ))}
          {item.taskIds.length > 0 && (
            <p className="mc-hint">
              Linked to {item.taskIds.length} open task
              {item.taskIds.length === 1 ? "" : "s"}.
            </p>
          )}
        </section>
      ))}

      <div style={{ marginTop: 10 }}>
        <label className="mc-label" htmlFor="ho-add">
          Add a patient
        </label>
        <PatientSearch
          key={addKey}
          id="ho-add"
          value={null}
          onChange={(p) => {
            if (!p) return;
            setF((prev) =>
              prev.items.some((i) => i.patientId === p.id) ||
              prev.items.length >= MAX_HANDOVER_ITEMS
                ? prev
                : { ...prev, items: [...prev.items, emptyItem(p)] }
            );
            setAddKey((k) => k + 1);
          }}
        />
      </div>

      {problem && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {problem}
        </div>
      )}
      {refused.length > 0 && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {refused.map((m) => (
            <div key={m}>{m}</div>
          ))}
        </div>
      )}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          marginTop: 16,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          onClick={submit}
          disabled={busy}
        >
          {busy ? "Saving…" : creating ? "Save the draft" : "Save changes"}
        </button>
      </div>
    </Modal>
  );
}
