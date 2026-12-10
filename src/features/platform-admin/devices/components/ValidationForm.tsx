"use client";

import { useState } from "react";

import { useValidate } from "@/features/platform-admin/devices/hooks";
import {
  VITAL_LABEL,
  type DeviceModel,
  type EvidenceKind,
  type ValidationInput,
  type VitalCode,
} from "@/features/platform-admin/devices/types";
import { Modal } from "@/shared/ui/Modal";

const MIN_TEXT = 20;

/**
 * Puts one firmware of a model on the approved list, only with evidence:
 * a cuff calibration report that the server re-computes and must find passing,
 * or a published study with its citation. No model is validated by the platform itself.
 */
export function ValidationForm({
  model,
  onClose,
  onSaved,
}: {
  model: DeviceModel;
  onClose: () => void;
  onSaved: () => void;
}) {
  const validate = useValidate(model.id);
  const [firmware, setFirmware] = useState("");
  const [kind, setKind] = useState<EvidenceKind>("calibration_report");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [covered, setCovered] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const toggle = (code: string) =>
    setCovered((v) =>
      v.includes(code) ? v.filter((c) => c !== code) : [...v, code]
    );

  const submit = async () => {
    if (!firmware.trim()) {
      setError("Enter the firmware version exactly as the bands report it.");
      return;
    }
    if (kind === "published_study") {
      if (reference.trim().length < MIN_TEXT) {
        setError(
          `Give the citation: authors, journal, year and DOI (at least ${MIN_TEXT} characters).`
        );
        return;
      }
      if (note.trim().length < MIN_TEXT) {
        setError(
          `Say why the study applies to this model and firmware (at least ${MIN_TEXT} characters).`
        );
        return;
      }
    }
    setError(null);
    const input: ValidationInput = {
      firmware_version: firmware.trim(),
      evidence_kind: kind,
      vitals_covered: covered,
      ...(note.trim() ? { note: note.trim() } : {}),
      ...(kind === "published_study"
        ? { evidence_reference: reference.trim() }
        : {}),
    };
    try {
      await validate.mutateAsync(input);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the evidence.");
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Approve ${model.manufacturer} ${model.model_name}`}
      subtitle="Bands on this firmware then produce verified readings. Other firmware stays unverified."
    >
      <div style={{ display: "grid", gap: 14 }}>
        <div>
          <label className="mc-label" htmlFor="dv-firmware">
            Firmware version
          </label>
          <input
            maxLength={64}
            id="dv-firmware"
            className="mc-input"
            value={firmware}
            onChange={(e) => setFirmware(e.target.value)}
          />
          <span className="mc-hint">Exactly as the bands report it.</span>
        </div>

        <div>
          <label className="mc-label" htmlFor="dv-kind">
            Evidence
          </label>
          <select
            id="dv-kind"
            className="mc-input"
            value={kind}
            onChange={(e) => setKind(e.target.value as EvidenceKind)}
          >
            <option value="calibration_report">
              Cuff calibration report from hospitals
            </option>
            <option value="published_study">Published study</option>
          </select>
        </div>

        {kind === "calibration_report" ? (
          <p className="mc-hint" style={{ margin: 0 }}>
            The server works out the cross-hospital cuff report for exactly this
            model and firmware now. It must pass criterion 1 of ISO 81060-2:2018
            on at least 255 pairs from 85 women, and is then frozen onto the
            approval.
          </p>
        ) : (
          <div>
            <label className="mc-label" htmlFor="dv-reference">
              Citation
            </label>
            <textarea
              id="dv-reference"
              className="mc-input"
              rows={3}
              value={reference}
              maxLength={500}
              onChange={(e) => setReference(e.target.value)}
            />
            <span className="mc-hint">
              Authors, title, journal, year and DOI of the study.
            </span>
          </div>
        )}

        <div>
          <label className="mc-label" htmlFor="dv-note">
            {kind === "published_study" ? "Why it applies" : "Note"}
          </label>
          <textarea
            id="dv-note"
            className="mc-input"
            rows={3}
            value={note}
            maxLength={2000}
            onChange={(e) => setNote(e.target.value)}
          />
          <span className="mc-hint">
            {kind === "published_study"
              ? "Why this study applies to this model and firmware."
              : "Optional."}
          </span>
        </div>

        {model.vitals_supported.length > 0 && (
          <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
            <legend className="mc-label">Readings the evidence covers</legend>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 18px" }}>
              {model.vitals_supported.map((code) => (
                <label key={code} className="mc-check">
                  <input
                    type="checkbox"
                    checked={covered.includes(code)}
                    onChange={() => toggle(code)}
                  />
                  {VITAL_LABEL[code as VitalCode] ?? code}
                </label>
              ))}
            </div>
          </fieldset>
        )}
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
          disabled={validate.isPending}
          onClick={submit}
        >
          {validate.isPending ? "Checking…" : "Approve this firmware"}
        </button>
      </div>
    </Modal>
  );
}
