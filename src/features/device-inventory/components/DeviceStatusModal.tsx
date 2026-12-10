"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import type { Device } from "@/features/monitoring/types";
import { Modal } from "@/shared/ui/Modal";

import { useSetDeviceStatus } from "../hooks";
import type { SettableStatus } from "../types";
import {
  STATUS_LABEL,
  reasonProblem,
  statusChoices,
  statusConsequence,
} from "../words";

/** Mark a band faulty, lost, returned or back in stock. A worn band comes off the woman at once, so that is said first. */
export function DeviceStatusModal({
  device,
  onClose,
}: {
  device: Device;
  onClose: () => void;
}) {
  const choices = statusChoices(device);
  const [status, setStatus] = useState<SettableStatus | "">(choices[0] ?? "");
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const save = useSetDeviceStatus();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!status) {
      setProblem("Choose what the band is now.");
      return;
    }
    const p = reasonProblem(reason);
    setProblem(p);
    if (p) return;
    save.mutate(
      { id: device.id, status, reason: reason.trim() },
      { onSuccess: onClose }
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Change the band's status"
      subtitle={`${device.serial_number}: now ${device.status_display}`}
    >
      <form onSubmit={submit} noValidate>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="mc-label">What is the band now?</legend>
          {choices.map((c) => (
            <label
              key={c}
              className="mc-check"
              style={{ display: "flex", gap: 8, margin: "6px 0" }}
            >
              <input
                type="radio"
                name="band-status"
                value={c}
                checked={status === c}
                onChange={() => {
                  setStatus(c);
                  setProblem(null);
                }}
              />
              {STATUS_LABEL[c]}
            </label>
          ))}
        </fieldset>

        {status && (
          <p className="mc-hint" data-testid="consequence">
            {statusConsequence(device, status)}
          </p>
        )}

        <label
          className="mc-label"
          htmlFor="band-reason"
          style={{ marginTop: 10 }}
        >
          Why? <span className="mc-hint">(optional)</span>
        </label>
        <textarea
          id="band-reason"
          className="mc-input"
          rows={3}
          value={reason}
          maxLength={500}
          onChange={(e) => setReason(e.target.value)}
        />

        {problem && (
          <p className="mc-alert mc-alert-error" role="alert">
            {problem}
          </p>
        )}
        {save.isError && (
          <p className="mc-alert mc-alert-error" role="alert">
            {refusalMessages(save.error, "Could not change the status.").join(
              " "
            )}
          </p>
        )}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 8,
            marginTop: 14,
          }}
        >
          <button
            type="button"
            className="mc-btn-ghost"
            disabled={save.isPending}
            onClick={onClose}
          >
            Cancel
          </button>
          <button type="submit" className="mc-btn" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
