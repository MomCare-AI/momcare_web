"use client";

import Link from "next/link";
import { useState } from "react";

import { ApiError, refusalMessages } from "@/core/api/request";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { useConsents } from "@/features/patient-record/hooks";
import { keepPhone } from "@/shared/lib/validation";
import { MapPicker, type MapPoint } from "@/shared/ui/MapPicker";
import { Modal } from "@/shared/ui/Modal";

import { useRequestAmbulance } from "../hooks";
import type { HospitalCase } from "../types";
import {
  ADDRESS_MAX,
  SEVERITY_OPTIONS,
  buildRequest,
  emptyRequest,
  requestProblems,
  type RequestForm,
} from "../words";

/** Both boxes hold a usable number: the pin shows that point. */
const pointOf = (latitude: string, longitude: string): MapPoint | null => {
  if (latitude.trim() === "" || longitude.trim() === "") return null;
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
};

/** Where the map opens when nothing is picked yet: a branch of this hospital
 *  whose admin saved its coordinates (else the map shows the world). */
const firstBranchPoint = (
  locations: {
    is_active: boolean;
    latitude: string | number | null;
    longitude: string | number | null;
  }[]
): MapPoint | null => {
  for (const l of locations) {
    if (!l.is_active || l.latitude == null || l.longitude == null) continue;
    const point = pointOf(String(l.latitude), String(l.longitude));
    if (point) return point;
  }
  return null;
};

/** The open case behind a "she already has one" refusal: the server names it. */
const openCaseOf = (e: unknown): string | null => {
  if (!(e instanceof ApiError) || e.code !== "case_already_open") return null;
  const id = (e.body as { case_id?: string | null } | null)?.case_id;
  return id ?? null;
};

function RequestModal({
  patientId,
  name,
  alertId,
  onClose,
}: {
  patientId: string;
  name: string;
  alertId?: string;
  onClose: () => void;
}) {
  const consents = useConsents(patientId);
  const locations = useLocations();
  const branchPoint = firstBranchPoint(locations.data?.results ?? []);
  const request = useRequestAmbulance();
  const [f, setF] = useState<RequestForm>(emptyRequest);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [refused, setRefused] = useState<string[]>([]);
  const [existing, setExisting] = useState<string | null>(null);
  const [made, setMade] = useState<HospitalCase | null>(null);
  const set = (patch: Partial<RequestForm>) =>
    setF((p) => ({ ...p, ...patch }));
  // Her standing consent, if she gave it. Anything else (never asked, withdrawn, not loaded) needs staff to confirm now.
  const standing =
    consents.data?.results.some(
      (c) => c.purpose === "emergency_location" && c.granted
    ) ?? false;

  const submit = () => {
    setRefused([]);
    setExisting(null);
    const found = requestProblems(f, standing);
    setProblems(found);
    if (Object.keys(found).length > 0) return;
    request.mutate(buildRequest(f, patientId, alertId), {
      onSuccess: (c) => setMade(c),
      onError: (e) => {
        setExisting(openCaseOf(e));
        setRefused(refusalMessages(e, "Could not send the request."));
      },
    });
  };

  if (made) {
    return (
      <Modal open onClose={onClose} title="Ambulance requested" subtitle={name}>
        <p style={{ margin: "0 0 12px", fontSize: 14 }}>
          The request was sent to the NGOs covering her area. The first to
          accept takes the case, and you will be told as it moves.
        </p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button type="button" className="mc-btn-ghost" onClick={onClose}>
            Close
          </button>
          <Link
            href={`/dashboard/emergencies?case=${made.id}`}
            className="mc-btn-dark"
          >
            Follow the case
          </Link>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Request an ambulance"
      subtitle={`${name}. Verified NGOs covering her district are asked, and the first to accept takes the case. Nothing is sent until you confirm.`}
    >
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="mc-label">How serious is it? *</legend>
        {SEVERITY_OPTIONS.map((o) => (
          <label
            key={o.value}
            className="mc-check"
            style={{ display: "block", marginBottom: 6 }}
          >
            <input
              type="radio"
              name="severity"
              checked={f.severity === o.value}
              onChange={() => set({ severity: o.value })}
            />{" "}
            {o.label}
            <span
              className="mc-hint"
              style={{ display: "block", marginLeft: 22 }}
            >
              {o.help}
            </span>
          </label>
        ))}
        {problems.severity && (
          <p className="mc-hint" style={{ color: "var(--c-danger, #b42318)" }}>
            {problems.severity}
          </p>
        )}
      </fieldset>

      <div style={{ marginTop: 12 }}>
        {standing ? (
          <p className="mc-meta" style={{ margin: 0 }}>
            She has agreed to share her location with the ambulance service.
          </p>
        ) : (
          <label className="mc-check">
            <input
              type="checkbox"
              checked={f.confirmed}
              onChange={(e) => set({ confirmed: e.target.checked })}
            />
            She agrees to share her location with the ambulance service for this
            request. It is recorded as confirmed by staff.
          </label>
        )}
        {problems.confirmed && (
          <p className="mc-hint" style={{ color: "var(--c-danger, #b42318)" }}>
            {problems.confirmed}
          </p>
        )}
      </div>

      <div className="mc-grid-even" style={{ marginTop: 12 }}>
        <div>
          <label className="mc-label" htmlFor="amb-address">
            Where to find her
          </label>
          <input
            id="amb-address"
            className="mc-input"
            maxLength={ADDRESS_MAX}
            value={f.address}
            onChange={(e) => set({ address: e.target.value })}
            aria-invalid={Boolean(problems.address)}
          />
          <p className="mc-hint">Blank uses the address on her record.</p>
          {problems.address && (
            <p
              className="mc-hint"
              style={{ color: "var(--c-danger, #b42318)" }}
            >
              {problems.address}
            </p>
          )}
        </div>
        <div>
          <label className="mc-label" htmlFor="amb-phone">
            Number to call her on
          </label>
          <input
            maxLength={20}
            id="amb-phone"
            className="mc-input"
            inputMode="tel"
            value={f.phone}
            onChange={(e) => set({ phone: keepPhone(e.target.value) })}
            aria-invalid={Boolean(problems.phone)}
          />
          <p className="mc-hint">Blank uses the number on her record.</p>
          {problems.phone && (
            <p
              className="mc-hint"
              style={{ color: "var(--c-danger, #b42318)" }}
            >
              {problems.phone}
            </p>
          )}
        </div>
        <div>
          <span className="mc-label">Her location on the map</span>
          <MapPicker
            label="Map: click where she is to fill in latitude and longitude"
            value={pointOf(f.latitude, f.longitude)}
            start={branchPoint}
            onPick={(p) =>
              set({ latitude: String(p.lat), longitude: String(p.lng) })
            }
          />
          <p className="mc-hint">
            Click where she is, or drag the pin; the numbers below fill in.
          </p>
        </div>
        <div>
          <label className="mc-label" htmlFor="amb-lat">
            Latitude
          </label>
          <input
            maxLength={12}
            id="amb-lat"
            className="mc-input"
            inputMode="decimal"
            value={f.latitude}
            onChange={(e) => set({ latitude: e.target.value })}
            aria-invalid={Boolean(problems.latitude)}
          />
          {problems.latitude && (
            <p
              className="mc-hint"
              style={{ color: "var(--c-danger, #b42318)" }}
            >
              {problems.latitude}
            </p>
          )}
        </div>
        <div>
          <label className="mc-label" htmlFor="amb-lng">
            Longitude
          </label>
          <input
            maxLength={12}
            id="amb-lng"
            className="mc-input"
            inputMode="decimal"
            value={f.longitude}
            onChange={(e) => set({ longitude: e.target.value })}
            aria-invalid={Boolean(problems.longitude)}
          />
          {problems.longitude && (
            <p
              className="mc-hint"
              style={{ color: "var(--c-danger, #b42318)" }}
            >
              {problems.longitude}
            </p>
          )}
        </div>
      </div>
      <p className="mc-hint">
        Coordinates are optional; with them the ambulance can work out when it
        will arrive.
      </p>

      {refused.length > 0 && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {refused.map((m) => (
            <div key={m}>{m}</div>
          ))}
          {existing && (
            <div style={{ marginTop: 6 }}>
              <Link href={`/dashboard/emergencies?case=${existing}`}>
                Open the case that is already running
              </Link>
            </div>
          )}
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
        <button
          type="button"
          className="mc-btn-ghost"
          disabled={request.isPending}
          onClick={onClose}
        >
          Not yet
        </button>
        <button
          type="button"
          className="mc-btn-danger"
          disabled={request.isPending}
          onClick={submit}
        >
          {request.isPending ? "Sending…" : "Request the ambulance"}
        </button>
      </div>
    </Modal>
  );
}

/** The button on a patient's record (and beside an alert): it opens the request, and sends nothing by itself. */
export function RequestAmbulanceButton({
  patientId,
  name,
  alertId,
}: {
  patientId: string;
  name: string;
  alertId?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="mc-btn-ghost mc-btn-sm"
        onClick={() => setOpen(true)}
      >
        Request an ambulance
      </button>
      {open && (
        <RequestModal
          patientId={patientId}
          name={name}
          alertId={alertId}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
