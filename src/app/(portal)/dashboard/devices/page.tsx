"use client";

import { bandHealth } from "@/features/monitoring/bandStatus";
import { useState } from "react";
import { checkRegistrationNumber } from "@/shared/lib/validation";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Plus, Radio, Watch } from "lucide-react";

import {
  useDevices,
  useRegisterDevice,
} from "@/features/monitoring/hooks/useMonitoring";
import { ACQUISITION_OPTIONS, type Device } from "@/features/monitoring/types";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { usePageTitle } from "@/hooks/usePageTitle";
import { DeviceActions } from "@/features/device-inventory/components/DeviceActions";
import { SelectField } from "@/shared/ui/SelectField";

/**
 * The hospital's stock of wearable bands — who has one, and who does not.
 *
 * Assigning a band is done from the patient's own page, where the pregnancy is
 * already on screen; this page is inventory, not the assignment flow. Its job
 * is the question inventory answers — how many bands exist, how many are on a
 * wrist right now, and which ones are broken or missing.
 */

const GROUPS = [
  { key: "assigned" as const, label: "Assigned" },
  { key: "in_stock" as const, label: "In stock" },
  { key: "attention" as const, label: "Needs attention" },
];

function groupOf(device: Device): (typeof GROUPS)[number]["key"] {
  if (device.status === "assigned") return "assigned";
  if (device.status === "in_stock") return "in_stock";
  return "attention"; // faulty, lost, returned — all need a human decision
}

export default function DevicesPage() {
  usePageTitle("Devices");
  const [tab, setTab] = useState<(typeof GROUPS)[number]["key"]>("assigned");
  const [showForm, setShowForm] = useState(false);

  const devices = useDevices();
  const rows = devices.data ?? [];
  const grouped = rows.filter((d) => groupOf(d) === tab);
  const counts = Object.fromEntries(
    GROUPS.map((g) => [g.key, rows.filter((d) => groupOf(d) === g.key).length])
  );

  return (
    <>
      {showForm && <RegisterForm onDone={() => setShowForm(false)} />}

      <div
        className="mc-tabs"
        role="tablist"
        aria-label="Filter by status"
        style={{ alignItems: "center" }}
      >
        {GROUPS.map((g) => {
          const active = g.key === tab;
          return (
            <button
              key={g.key}
              type="button"
              role="tab"
              aria-selected={active}
              aria-current={active ? "page" : undefined}
              className="mc-tab"
              onClick={() => setTab(g.key)}
            >
              {g.label}
              <span className="mc-tab-count">{counts[g.key] ?? 0}</span>
            </button>
          );
        })}
        <Link
          href="/dashboard/devices/calibration"
          className="mc-btn-ghost mc-btn-sm"
          style={{ marginLeft: "auto", marginBottom: 8, flexShrink: 0 }}
        >
          Cuff checks
        </Link>
        <button
          type="button"
          className="mc-btn mc-btn-sm"
          style={{ marginLeft: 8, marginBottom: 8, flexShrink: 0 }}
          onClick={() => setShowForm((v) => !v)}
        >
          <Plus size={14} strokeWidth={2.2} aria-hidden />
          Register device
        </button>
      </div>

      {devices.isPending && (
        <div className="mc-alertlist">
          <RowSkeleton count={4} variant="card" />
        </div>
      )}

      {devices.isError && (
        <EmptyState
          title="Devices unavailable"
          text="This is not a statement that no device exists — the list could not be loaded. Refresh to try again."
        />
      )}

      {devices.isSuccess && grouped.length === 0 && (
        <EmptyState
          icon={<Watch size={20} strokeWidth={1.9} aria-hidden />}
          title={
            tab === "assigned"
              ? "No band is currently assigned"
              : tab === "in_stock"
                ? "Nothing waiting in stock"
                : "Nothing needs attention"
          }
          text={
            tab === "in_stock"
              ? "Register a device to add it to the hospital's stock."
              : "Devices move here as their status changes."
          }
        />
      )}

      <div className="mc-alertlist">
        {grouped.map((device, index) => (
          <DeviceRow key={device.id} device={device} index={index} />
        ))}
      </div>
    </>
  );
}

function DeviceRow({ device, index }: { device: Device; index: number }) {
  const health = bandHealth(device);
  // The rows rise in one after another; anyone who asked the system for less
  // motion gets them in place at once.
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className="mc-alertrow"
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: Math.min(index, 8) * 0.03 }}
    >
      <div className="mc-alertrow-head" style={{ cursor: "default" }}>
        <div className="mc-alertrow-main">
          <div className="mc-alertrow-top">
            <span className="mc-alertrow-name">
              <Radio size={14} strokeWidth={2} aria-hidden />{" "}
              {device.serial_number}
            </span>
            <span
              className={`mc-badge ${
                device.status === "assigned"
                  ? "mc-badge-stable"
                  : device.status === "in_stock"
                    ? "mc-badge-info"
                    : "mc-badge-critical"
              }`}
            >
              {device.status_display}
            </span>
          </div>
          <div className="mc-alertrow-reasons" data-testid="band-health">
            <span className="mc-badge mc-badge-neutral">
              {health.connection}
            </span>
            <span>{health.paired}</span>
            <span>{health.battery}</span>
            {health.firmware && <span>{health.firmware}</span>}
            <span>{health.lastData.text}</span>
          </div>
          {health.unverified && (
            <div className="mc-alertrow-reasons">
              <span>{health.unverified}</span>
            </div>
          )}
          {device.notes && (
            <div className="mc-alertrow-reasons">
              <span>{device.notes}</span>
            </div>
          )}
        </div>

        <div className="mc-alertrow-meta">
          {device.is_assigned ? (
            <>
              <span>{device.wearer_name}</span>
              {device.wearer_patient_id && (
                <Link
                  href={`/dashboard/patients/${device.wearer_patient_id}`}
                  className="mc-link"
                >
                  Open patient
                </Link>
              )}
            </>
          ) : (
            <span>{device.acquisition_display || "Not yet assigned"}</span>
          )}
          <DeviceActions device={device} />
        </div>
      </div>
    </motion.div>
  );
}

function RegisterForm({ onDone }: { onDone: () => void }) {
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
      { onSuccess: onDone }
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mc-card mc-card-body"
      style={{ marginBottom: 16 }}
    >
      <div className="mc-formgrid">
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
          <SelectField id="acquisition" name="acquisition" className="mc-input">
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
        <p className="mc-alert mc-alert-error" style={{ marginTop: 12 }}>
          {(register.error as Error).message}
        </p>
      )}
      <div className="mc-actions" style={{ marginTop: 14, marginBottom: 0 }}>
        <button
          type="submit"
          className="mc-btn mc-btn-sm"
          disabled={register.isPending}
        >
          {register.isPending ? "Registering…" : "Add to stock"}
        </button>
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          onClick={onDone}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
