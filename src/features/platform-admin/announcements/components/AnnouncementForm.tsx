"use client";

import { useState } from "react";

import { useSaveAnnouncement } from "@/features/platform-admin/announcements/hooks";
import {
  PORTALS,
  ROLES,
  SEVERITIES,
  type Announcement,
  type Severity,
} from "@/features/platform-admin/announcements/types";
import { Modal } from "@/shared/ui/Modal";

import { TenantPicker } from "./TenantPicker";

const TITLE_MAX = 120;
const BODY_MAX = 2000;

/** ISO time -> the value a datetime-local box wants, in the viewer's own time zone. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const toIso = (local: string): string | null =>
  local ? new Date(local).toISOString() : null;

/** Writes a draft announcement, or edits one that is still a draft. Nothing is shown to anyone until it is published. */
export function AnnouncementForm({
  announcement,
  onClose,
  onSaved,
}: {
  /** Omit to write a new one. */
  announcement?: Announcement;
  onClose: () => void;
  onSaved: (saved: Announcement) => void;
}) {
  const save = useSaveAnnouncement();
  const [title, setTitle] = useState(announcement?.title ?? "");
  const [body, setBody] = useState(announcement?.body ?? "");
  const [severity, setSeverity] = useState<Severity>(
    announcement?.severity ?? "info"
  );
  const [portals, setPortals] = useState<string[]>(
    announcement?.audience_portals ?? []
  );
  const [roles, setRoles] = useState<string[]>(
    announcement?.audience_roles ?? []
  );
  const [orgIds, setOrgIds] = useState<string[]>(
    announcement?.organization_ids ?? []
  );
  const [ngoIds, setNgoIds] = useState<string[]>(announcement?.ngo_ids ?? []);
  const [names, setNames] = useState<Record<string, string>>({});
  const [startsAt, setStartsAt] = useState(
    toLocalInput(announcement?.starts_at ?? null)
  );
  const [endsAt, setEndsAt] = useState(
    toLocalInput(announcement?.ends_at ?? null)
  );
  const [error, setError] = useState<string | null>(null);

  const hasHospitals =
    portals.includes("hospital") || portals.includes("patient_app");
  const hasNgos = portals.includes("ngo") || portals.includes("ngo_field_app");

  const togglePortal = (value: string) => {
    const next = portals.includes(value)
      ? portals.filter((p) => p !== value)
      : [...portals, value];
    setPortals(next);
    // What belonged to a portal that was just unticked goes with it.
    setRoles((r) =>
      r.filter((code) =>
        next.includes(ROLES.find((x) => x.value === code)?.portal ?? "")
      )
    );
    if (!next.includes("hospital") && !next.includes("patient_app"))
      setOrgIds([]);
    if (!next.includes("ngo") && !next.includes("ngo_field_app")) setNgoIds([]);
  };

  const toggleRole = (value: string) =>
    setRoles((r) =>
      r.includes(value) ? r.filter((x) => x !== value) : [...r, value]
    );

  const submit = async () => {
    if (!title.trim()) return setError("Write a title.");
    if (!body.trim()) return setError("Write the message.");
    if (portals.length === 0)
      return setError("Choose who should see it: at least one place.");
    if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt))
      return setError("It has to end after it starts.");
    if (endsAt && new Date(endsAt) <= new Date())
      return setError("The end has to be in the future.");
    setError(null);
    try {
      const saved = await save.mutateAsync({
        id: announcement?.id,
        input: {
          title: title.trim(),
          body: body.trim(),
          severity,
          audience_portals: portals,
          audience_roles: roles,
          organization_ids: hasHospitals ? orgIds : [],
          ngo_ids: hasNgos ? ngoIds : [],
          starts_at: toIso(startsAt),
          ends_at: toIso(endsAt),
        },
      });
      onSaved(saved);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not save the announcement."
      );
    }
  };

  const roleChoices = ROLES.filter((r) => portals.includes(r.portal));

  return (
    <Modal
      open
      onClose={onClose}
      title={announcement ? "Edit announcement" : "New announcement"}
      subtitle="It is saved as a draft. Nobody sees it until you publish it."
    >
      <div style={{ display: "grid", gap: 14 }}>
        <div>
          <label className="mc-label" htmlFor="an-title">
            Title
          </label>
          <input
            id="an-title"
            className="mc-input"
            maxLength={TITLE_MAX}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <label className="mc-label" htmlFor="an-body">
            Message
          </label>
          <textarea
            id="an-body"
            className="mc-input"
            rows={4}
            maxLength={BODY_MAX}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <span className="mc-hint">
            Plain text only, no links or formatting. {body.length} of {BODY_MAX}
            .
          </span>
        </div>
        <div>
          <label className="mc-label" htmlFor="an-severity">
            Kind
          </label>
          <select
            id="an-severity"
            className="mc-input"
            style={{ maxWidth: 260 }}
            value={severity}
            onChange={(e) => setSeverity(e.target.value as Severity)}
          >
            {SEVERITIES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
          <legend className="mc-label">Who sees it</legend>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 18px" }}>
            {PORTALS.map((p) => (
              <label key={p.value} className="mc-check">
                <input
                  type="checkbox"
                  checked={portals.includes(p.value)}
                  onChange={() => togglePortal(p.value)}
                />
                {p.label}
              </label>
            ))}
          </div>
        </fieldset>

        {roleChoices.length > 0 && (
          <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
            <legend className="mc-label">Only these roles</legend>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 18px" }}>
              {roleChoices.map((r) => (
                <label key={r.value} className="mc-check">
                  <input
                    type="checkbox"
                    checked={roles.includes(r.value)}
                    onChange={() => toggleRole(r.value)}
                  />
                  {r.label}
                </label>
              ))}
            </div>
            <span className="mc-hint">
              None ticked means every role in the places above.
            </span>
          </fieldset>
        )}

        {hasHospitals && (
          <div>
            <div className="mc-label">Only these hospitals</div>
            <TenantPicker
              kind="hospital"
              ids={orgIds}
              names={names}
              onChange={(ids, n) => {
                setOrgIds(ids);
                setNames(n);
              }}
            />
          </div>
        )}
        {hasNgos && (
          <div>
            <div className="mc-label">Only these NGOs</div>
            <TenantPicker
              kind="ngo"
              ids={ngoIds}
              names={names}
              onChange={(ids, n) => {
                setNgoIds(ids);
                setNames(n);
              }}
            />
          </div>
        )}

        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          <div>
            <label className="mc-label" htmlFor="an-starts">
              Starts
            </label>
            <input
              id="an-starts"
              type="datetime-local"
              className="mc-input"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
            />
            <span className="mc-hint">Empty: when you publish it.</span>
          </div>
          <div>
            <label className="mc-label" htmlFor="an-ends">
              Ends
            </label>
            <input
              id="an-ends"
              type="datetime-local"
              className="mc-input"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
            />
            <span className="mc-hint">Empty: until you withdraw it.</span>
          </div>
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
          onClick={() => void submit()}
        >
          {save.isPending
            ? "Saving…"
            : announcement
              ? "Save draft"
              : "Save as draft"}
        </button>
      </div>
    </Modal>
  );
}
