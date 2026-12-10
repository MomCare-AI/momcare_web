"use client";

import { useState } from "react";
import Link from "next/link";

import { ApiError } from "@/core/api/request";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { formatDay } from "@/shared/lib/zoned";
import { Modal } from "@/shared/ui/Modal";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import {
  useAcceptTransfer,
  useCancelTransfer,
  useDeclineTransfer,
  useHospitalDirectory,
  useRequestTransfer,
  useTransfer,
} from "../hooks";
import type { DirectoryHospital, Transfer, TransferReason } from "../types";
import { NOTE_MAX, REASONS, summaryLines } from "../words";

const failure = (e: unknown, fallback: string) =>
  e instanceof Error ? e.message : fallback;

export function RequestTransferModal({
  patient,
  ownOrganizationId,
  onClose,
}: {
  patient: { id: string; name: string };
  /** Her own hospital is not a place to send her. */
  ownOrganizationId: string;
  onClose: () => void;
}) {
  const request = useRequestTransfer();
  const [search, setSearch] = useState("");
  const directory = useHospitalDirectory(search);
  const [hospital, setHospital] = useState<DirectoryHospital | null>(null);
  const [location, setLocation] = useState("");
  const [reason, setReason] = useState<TransferReason | "">("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [sent, setSent] = useState<Transfer | null>(null);

  if (sent) {
    return (
      <Modal open onClose={onClose} title="Request sent">
        <p style={{ margin: "0 0 12px", fontSize: 14, lineHeight: 1.5 }}>
          {sent.to_hospital.name} has been asked to take {patient.name}. They
          see only her name, date of birth, a masked ID number and city until
          they accept. You can withdraw the request while it waits.
        </p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button type="button" className="mc-btn-ghost" onClick={onClose}>
            Close
          </button>
          <Link href="/dashboard/transfers" className="mc-btn">
            See transfers
          </Link>
        </div>
      </Modal>
    );
  }

  const choices = (directory.data?.results ?? []).filter(
    (h) => h.id !== ownOrganizationId
  );
  return (
    <Modal
      open
      onClose={onClose}
      title="Transfer to another hospital"
      subtitle={`${patient.name}. Nothing moves until the other hospital accepts. Then her whole record moves to them, and you keep a read-only copy of what you held.`}
    >
      <label className="mc-label" htmlFor="tr-search">
        Hospital <span className="mc-req">*</span>
      </label>
      {hospital ? (
        <div className="mc-row">
          <div className="mc-row-main">
            <div className="mc-row-title">{hospital.name}</div>
            <div className="mc-row-meta">
              {[hospital.city, hospital.country].filter(Boolean).join(", ")}
            </div>
          </div>
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={() => {
              setHospital(null);
              setLocation("");
            }}
          >
            Change
          </button>
        </div>
      ) : (
        <>
          <input
            maxLength={100}
            id="tr-search"
            className="mc-input"
            placeholder="Search by hospital name or city"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div role="list" aria-label="Hospitals" style={{ marginTop: 6 }}>
            {directory.isPending && <RowSkeleton count={2} variant="plain" />}
            {choices.map((h) => (
              <button
                key={h.id}
                type="button"
                role="listitem"
                className="mc-row"
                style={{ width: "100%", textAlign: "left" }}
                onClick={() => setHospital(h)}
              >
                <div className="mc-row-main">
                  <div className="mc-row-title">{h.name}</div>
                  <div className="mc-row-meta">
                    {[h.city, h.country].filter(Boolean).join(", ")}
                  </div>
                </div>
              </button>
            ))}
            {directory.data && choices.length === 0 && (
              <p className="mc-hint">No other hospital matches.</p>
            )}
          </div>
        </>
      )}
      {fields.to_organization && (
        <div className="mc-field-error">{fields.to_organization[0]}</div>
      )}

      {hospital && hospital.locations.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <label className="mc-label" htmlFor="tr-branch">
            Branch (optional)
          </label>
          <select
            id="tr-branch"
            className="mc-input"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          >
            <option value="">Let them choose</option>
            {hospital.locations.map((l) => (
              <option key={l.id} value={l.id}>
                {[l.name, l.city].filter(Boolean).join(" · ")}
              </option>
            ))}
          </select>
          {fields.to_location && (
            <div className="mc-field-error">{fields.to_location[0]}</div>
          )}
        </div>
      )}

      <div style={{ marginTop: 12 }}>
        <label className="mc-label" htmlFor="tr-reason">
          Why <span className="mc-req">*</span>
        </label>
        <select
          id="tr-reason"
          className="mc-input"
          value={reason}
          onChange={(e) => setReason(e.target.value as TransferReason | "")}
        >
          <option value="">Choose…</option>
          {REASONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
        {fields.reason && (
          <div className="mc-field-error">{fields.reason[0]}</div>
        )}
      </div>

      <div style={{ marginTop: 12 }}>
        <label className="mc-label" htmlFor="tr-note">
          Note for the other hospital (optional)
        </label>
        <textarea
          id="tr-note"
          className="mc-input"
          rows={4}
          maxLength={NOTE_MAX}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <p className="mc-hint">
          They read this before they accept. It is the only clinical information
          they get until then.
        </p>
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
          marginTop: 16,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={!hospital || !reason || request.isPending}
          onClick={() => {
            if (!hospital || !reason) return;
            setError(null);
            setFields({});
            request.mutate(
              {
                patient: patient.id,
                to_organization: hospital.id,
                to_location: location,
                reason,
                note,
              },
              {
                onSuccess: setSent,
                onError: (e) => {
                  setError(failure(e, "Could not send the request."));
                  if (e instanceof ApiError) setFields(e.fields);
                },
              }
            );
          }}
        >
          {request.isPending ? "Sending…" : "Send request"}
        </button>
      </div>
    </Modal>
  );
}

export function AcceptModal({
  t,
  onClose,
}: {
  t: Transfer;
  onClose: () => void;
}) {
  const accept = useAcceptTransfer();
  const locations = useLocations();
  const [location, setLocation] = useState("");
  const [mrn, setMrn] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const own = (locations.data?.results ?? []).filter((l) => l.is_active);
  const who =
    `${t.patient_summary.first_name} ${t.patient_summary.last_name}`.trim();
  return (
    <Modal
      open
      onClose={onClose}
      title="Accept this patient"
      subtitle={`${who}. Her whole record moves to your hospital in one step, all or nothing. Her care team is cleared: assign your own doctor, nurse and care manager afterwards.`}
    >
      <label className="mc-label" htmlFor="acc-branch">
        Branch
      </label>
      <select
        id="acc-branch"
        className="mc-input"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
      >
        <option value="">
          {t.requested_location
            ? `The branch they asked for (${t.requested_location.name})`
            : "Your hospital's default branch"}
        </option>
        {own.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
      </select>
      {fields.location && (
        <div className="mc-field-error">{fields.location[0]}</div>
      )}

      <div style={{ marginTop: 12 }}>
        <label className="mc-label" htmlFor="acc-mrn">
          Your medical record number (optional)
        </label>
        <input
          id="acc-mrn"
          className="mc-input"
          maxLength={100}
          value={mrn}
          onChange={(e) => setMrn(e.target.value)}
        />
        <p className="mc-hint">
          Without one she arrives with none. The sending hospital&apos;s number
          stays theirs.
        </p>
        {fields.mrn && <div className="mc-field-error">{fields.mrn[0]}</div>}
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
          marginTop: 16,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={accept.isPending}
          onClick={() => {
            setError(null);
            setFields({});
            accept.mutate(
              { id: t.id, location, mrn },
              {
                onSuccess: onClose,
                onError: (e) => {
                  setError(failure(e, "Could not accept the transfer."));
                  if (e instanceof ApiError) setFields(e.fields);
                },
              }
            );
          }}
        >
          {accept.isPending
            ? "Moving her record…"
            : "Accept and move her record"}
        </button>
      </div>
    </Modal>
  );
}

export function DeclineModal({
  t,
  onClose,
}: {
  t: Transfer;
  onClose: () => void;
}) {
  const decline = useDeclineTransfer();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal
      open
      onClose={onClose}
      title="Decline this transfer"
      subtitle="Nothing moves. The sending hospital reads your reason and can refer her elsewhere."
    >
      <label className="mc-label" htmlFor="dec-reason">
        Reason <span className="mc-req">*</span>
      </label>
      <textarea
        id="dec-reason"
        className="mc-input"
        rows={4}
        maxLength={500}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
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
          marginTop: 16,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn-danger"
          disabled={!reason.trim() || decline.isPending}
          onClick={() =>
            decline.mutate(
              { id: t.id, reason },
              {
                onSuccess: onClose,
                onError: (e) => setError(failure(e, "Could not decline.")),
              }
            )
          }
        >
          {decline.isPending ? "Declining…" : "Decline transfer"}
        </button>
      </div>
    </Modal>
  );
}

export function CancelTransferModal({
  t,
  onClose,
}: {
  t: Transfer;
  onClose: () => void;
}) {
  const cancel = useCancelTransfer();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal
      open
      onClose={onClose}
      title="Withdraw this request"
      subtitle={`${t.to_hospital.name} is told you have withdrawn it. She stays your patient.`}
    >
      <label className="mc-label" htmlFor="can-reason">
        Reason (optional)
      </label>
      <textarea
        id="can-reason"
        className="mc-input"
        rows={3}
        maxLength={500}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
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
          marginTop: 16,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Keep it
        </button>
        <button
          type="button"
          className="mc-btn-danger"
          disabled={cancel.isPending}
          onClick={() =>
            cancel.mutate(
              { id: t.id, reason },
              {
                onSuccess: onClose,
                onError: (e) =>
                  setError(failure(e, "Could not withdraw the request.")),
              }
            )
          }
        >
          {cancel.isPending ? "Withdrawing…" : "Withdraw request"}
        </button>
      </div>
    </Modal>
  );
}

const SIDE: Record<string, string> = {
  sender: "Sending hospital",
  receiver: "Receiving hospital",
  system: "System",
};

/** Every step of a transfer, which both hospitals see. */
export function DetailModal({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const { data, isPending, isError, error } = useTransfer(id);
  return (
    <Modal
      open
      onClose={onClose}
      title="Transfer history"
      subtitle="Every step, as both hospitals see it."
    >
      {isPending ? (
        <RowSkeleton count={3} variant="plain" />
      ) : isError ? (
        <div className="mc-alert mc-alert-error" role="alert">
          {failure(error, "Could not load this transfer.")}
        </div>
      ) : (
        <>
          {summaryLines(data.summary).length > 0 && (
            <ul style={{ margin: "0 0 12px", paddingLeft: 18, fontSize: 14 }}>
              {summaryLines(data.summary).map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          )}
          <div className="mc-rows">
            {(data.events ?? []).map((e) => (
              <div
                key={e.id}
                className="mc-row"
                style={{ alignItems: "flex-start" }}
              >
                <div className="mc-row-main">
                  <div className="mc-row-title">{e.kind_display}</div>
                  <div className="mc-row-meta">
                    {[
                      SIDE[e.side] ?? e.side,
                      e.actor_name,
                      formatDateTime(e.created_at),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                  {e.detail && <div className="mc-row-meta">{e.detail}</div>}
                </div>
              </div>
            ))}
          </div>
          <p className="mc-hint" style={{ marginTop: 10 }}>
            Requested {formatDateTime(data.requested_at)} by{" "}
            {data.requested_by_name}
            {data.patient_summary.date_of_birth
              ? ` · her date of birth ${formatDay(data.patient_summary.date_of_birth)}`
              : ""}
          </p>
        </>
      )}
      <div
        style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
