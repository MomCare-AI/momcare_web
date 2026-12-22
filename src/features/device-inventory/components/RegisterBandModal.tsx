"use client";

import { useState } from "react";

import { useRegisterDevice } from "@/features/monitoring/hooks/useMonitoring";
import { ACQUISITION_OPTIONS } from "@/features/monitoring/types";
import { checkRegistrationNumber } from "@/shared/lib/validation";
import { Modal } from "@/shared/ui/Modal";
import { SelectField } from "@/shared/ui/SelectField";

/** Adds a band to the hospital's stock. */
export function RegisterBandModal({ onClose }: { onClose: () => void }) {
  const register = useRegisterDevice();
  const [serialProblem, setSerialProblem] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Read the field directly rather than through React state — consistent
    // with the rest of the portal's forms, and correct even if a serial is
    // ever pasted from a scanner that fires no keystroke events.
    const form = new FormData(e.currentTarget);
    const serial = String(form.get("serial") ?? "").trim();
    const problem = checkRegistrationNumber(serial, "Serial number");
    setSerialProblem(problem);
    if (problem) return;
    const acquisition = String(form.get("acquisition") ?? "");
    register.mutate(
      { serialNumber: serial, acquisition },
      { onSuccess: onClose }
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Register device"
      subtitle="It goes into the hospital's stock. Give it to a patient from her own page."
    >
      <form onSubmit={handleSubmit}>
        <div className="mc-formgrid" style={{ marginBottom: 0 }}>
          <div>
            <label className="mc-label" htmlFor="serial">
              Serial number
            </label>
            <input
              id="serial"
              name="serial"
              className="mc-input"
              maxLength={40}
              aria-invalid={serialProblem ? true : undefined}
              onChange={() => setSerialProblem(null)}
              onBlur={(e) =>
                setSerialProblem(
                  checkRegistrationNumber(
                    e.currentTarget.value.trim(),
                    "Serial number"
                  )
                )
              }
              placeholder="e.g. MC-2026-0413"
              autoFocus
              required
            />
            {serialProblem && (
              <span className="mc-field-error" role="alert">
                {serialProblem}
              </span>
            )}
          </div>
          <div>
            <label className="mc-label" htmlFor="acquisition">
              How it will be supplied
            </label>
            {/* Optional on purpose: stock is often bought before anyone decides
                how it gets handed out, and it can still be set at assignment.
                A default would put a billing arrangement nobody agreed to on
                the record. */}
            <SelectField
              id="acquisition"
              name="acquisition"
              className="mc-input"
            >
              <option value="">Not decided yet</option>
              {ACQUISITION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectField>
          </div>
        </div>
        {register.error && (
          <p className="mc-alert mc-alert-error" style={{ marginTop: 14 }}>
            {(register.error as Error).message}
          </p>
        )}
        <div className="mc-modal-actions mt-4">
          <button type="button" className="mc-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="mc-btn"
            disabled={register.isPending}
          >
            {register.isPending ? "Registering…" : "Add to stock"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
