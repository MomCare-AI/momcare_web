"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { checkLabel, checkText, useFieldChecks } from "@/shared/lib/validation";
import { AlertCircle, Check, Pencil, Plus, Tag, Trash2 } from "lucide-react";

import { usePortal } from "@/app/(portal)/dashboard/portal";
import {
  useCreateStatusLabel,
  useDeleteStatusLabel,
  useStatusLabels,
  useUpdateStatusLabel,
} from "@/features/statuses/hooks/useStatuses";
import type { StatusLabel } from "@/features/statuses/types";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/ActionMenu";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";
import { Modal } from "@/shared/ui/Modal";
import { Panel } from "@/features/reports/components/Panel";
import { SearchBox } from "./SearchBox";
import s from "./manage.module.css";

const DEFAULT_COLOR = "#0358ff";
const PRESET_COLORS = ["#1f9254", "#f0972b", "#c0392b", "#31b6d6", "#26333f"];

/**
 * Hospital-invented status vocabulary ("Critical", "Telehealth Connected",
 * "Waiting"...) — a catalogue that powers a picker when logging a status on
 * a patient (`PatientStatusPanel`), not a constraint on what can be logged
 * (`PatientStatus` has no FK back here, matching the reference platform).
 * Added 25 Sep 2026 alongside `ClinicalTag` as a genuinely separate model —
 * `description` here is real and persisted, unlike the disclosed-fake field
 * on the Clinical Tags tab.
 */
export function StatusLabelsTab() {
  const labelsQuery = useStatusLabels();
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const labels = useMemo(
    () => labelsQuery.data?.results ?? [],
    [labelsQuery.data]
  );
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? labels.filter((l) => l.name.toLowerCase().includes(q)) : labels;
  }, [labels, search]);

  return (
    <>
      {labelsQuery.isPending && <Loader label="Loading the statuses" />}

      {labelsQuery.isError && (
        <Panel title="Statuses">
          <EmptyState
            icon={<Tag size={20} strokeWidth={1.9} aria-hidden />}
            title="Couldn't load statuses"
            text="This is a problem reaching the server, not an empty list. Refresh to try again."
          />
        </Panel>
      )}

      {labelsQuery.isSuccess && (
        <Panel
          title="Statuses"
          note="Your hospital's own words for where a patient stands, offered when a status is logged on her record"
          flush
          controls={
            <>
              <SearchBox
                value={search}
                onChange={setSearch}
                placeholder="Search statuses…"
                label="Search statuses"
              />
              <button className="mc-btn" onClick={() => setShowCreate(true)}>
                <Plus size={16} strokeWidth={1.9} aria-hidden />
                Create status
              </button>
            </>
          }
        >
          {rows.length === 0 ? (
            <EmptyState
              icon={<Tag size={20} strokeWidth={1.9} aria-hidden />}
              title={
                labels.length === 0 ? "No statuses yet" : "No statuses match"
              }
              text={
                labels.length === 0
                  ? "Create a status label to power the picker on a patient's record."
                  : "Try a different search term."
              }
            />
          ) : (
            <div className="mc-dtable-wrap">
              <table className="mc-dtable" aria-label="Statuses">
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Description</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((label) => (
                    <tr key={label.id}>
                      <td>
                        <StatusPill label={label} />
                      </td>
                      <td>{label.description || "No description"}</td>
                      <td style={{ textAlign: "right" }}>
                        <StatusActionMenu label={label} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      <StatusFormModal open={showCreate} onClose={() => setShowCreate(false)} />
    </>
  );
}

/** The hospital's colour as a dot: words in a pale colour are hard to read. */
function StatusPill({ label }: { label: StatusLabel }) {
  return (
    <span className={s.label} style={colour(label.color ?? DEFAULT_COLOR)}>
      <i aria-hidden />
      {label.name}
    </span>
  );
}

const colour = (value: string) => ({ "--colour": value }) as CSSProperties;

function StatusActionMenu({ label }: { label: StatusLabel }) {
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <ActionMenu label="Status actions">
        <ActionMenuItem
          icon={<Pencil size={16} strokeWidth={1.9} aria-hidden />}
          label="Edit"
          onClick={() => setShowEdit(true)}
        />
        <ActionMenuItem
          icon={<Trash2 size={16} strokeWidth={1.9} aria-hidden />}
          label="Remove"
          danger
          onClick={() => setShowDelete(true)}
        />
      </ActionMenu>

      <StatusFormModal
        open={showEdit}
        onClose={() => setShowEdit(false)}
        label={label}
      />
      <DeleteStatusModal
        open={showDelete}
        onClose={() => setShowDelete(false)}
        label={label}
      />
    </div>
  );
}

function StatusFormModal({
  open,
  onClose,
  label,
}: {
  open: boolean;
  onClose: () => void;
  label?: StatusLabel;
}) {
  const { org } = usePortal();
  const createLabel = useCreateStatusLabel();
  const updateLabel = useUpdateStatusLabel();
  const isEdit = !!label;

  const [form, setForm] = useState({
    name: label?.name ?? "",
    description: label?.description ?? "",
    color: label?.color ?? DEFAULT_COLOR,
  });
  const [error, setError] = useState<string | null>(null);

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setForm({
        name: label?.name ?? "",
        description: label?.description ?? "",
        color: label?.color ?? DEFAULT_COLOR,
      });
      setError(null);
    }
  }

  const pending = createLabel.isPending || updateLabel.isPending;

  const checks = useFieldChecks(() => ({
    name: checkLabel(form.name, "Status name", { max: 30 }),
    description: checkText(form.description ?? "", "Description", { max: 200 }),
  }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const problem = checks.validateAll();
    if (problem) {
      setError(problem);
      return;
    }
    try {
      if (isEdit) {
        await updateLabel.mutateAsync({
          labelId: label.id,
          input: {
            name: form.name,
            description: form.description,
            color: form.color,
          },
        });
      } else {
        await createLabel.mutateAsync({
          name: form.name,
          description: form.description,
          color: form.color,
          organization: org.id,
        });
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save this status."
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit status" : "Create status"}
      subtitle={
        isEdit
          ? "Update this status's name, description and color"
          : "Define a reusable status for your organization"
      }
      icon={<Tag size={17} strokeWidth={2} aria-hidden />}
      tinted
    >
      <form onSubmit={submit}>
        <div style={{ marginBottom: 16 }}>
          <label className="mc-label" htmlFor="status-form-name">
            Status name <span className="mc-req">*</span>
          </label>
          <input
            id="status-form-name"
            className="mc-input"
            required
            maxLength={30}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Critical, Telehealth Connected"
            onBlur={() => checks.touch("name")}
          />
          {checks.error("name") && (
            <span className="mc-field-error" role="alert">
              {checks.error("name")}
            </span>
          )}
          <div className="mc-hint" style={{ textAlign: "right", marginTop: 4 }}>
            {form.name.length}/30
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label className="mc-label" htmlFor="status-form-description">
            Description
          </label>
          <textarea
            id="status-form-description"
            className="mc-input"
            rows={3}
            maxLength={200}
            style={{ resize: "vertical" }}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe when this status applies…"
            onBlur={() => checks.touch("description")}
          />
          {checks.error("description") && (
            <span className="mc-field-error" role="alert">
              {checks.error("description")}
            </span>
          )}
          <div className="mc-hint" style={{ textAlign: "right", marginTop: 4 }}>
            {form.description.length}/200
          </div>
        </div>

        <div>
          <label className="mc-label">
            Color <span className="mc-req">*</span>
          </label>
          <div className={s.swatches}>
            {PRESET_COLORS.map((c) => {
              const selected = form.color.toLowerCase() === c.toLowerCase();
              return (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  aria-pressed={selected}
                  style={colour(c)}
                  onClick={() => setForm({ ...form, color: c })}
                >
                  {selected && (
                    <Check size={16} strokeWidth={3} color="#fff" aria-hidden />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <p className="mc-alert mc-alert-error" style={{ marginTop: 16 }}>
            <AlertCircle size={16} strokeWidth={1.9} aria-hidden />
            {error}
          </p>
        )}

        <div className="mc-modal-foot">
          <button
            type="button"
            className="mc-btn-ghost"
            onClick={onClose}
            disabled={pending}
          >
            Cancel
          </button>
          <button type="submit" className="mc-btn" disabled={pending}>
            {isEdit ? null : <Plus size={16} strokeWidth={1.9} aria-hidden />}
            {pending ? "Saving…" : isEdit ? "Save changes" : "Create status"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function DeleteStatusModal({
  open,
  onClose,
  label,
}: {
  open: boolean;
  onClose: () => void;
  label: StatusLabel;
}) {
  const deleteLabel = useDeleteStatusLabel();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Remove status"
      subtitle={label.name}
    >
      <p className="mc-hint">
        This removes the status from the catalogue picker. Statuses already
        logged on a patient&apos;s record are unaffected — they carry their own
        name/description/color, not a reference to this entry.
      </p>

      {deleteLabel.isError && (
        <p className="mc-alert mc-alert-error" style={{ marginTop: 12 }}>
          {deleteLabel.error instanceof Error
            ? deleteLabel.error.message
            : "Could not remove this status."}
        </p>
      )}

      <div className="mc-modal-foot">
        <button
          type="button"
          className="mc-btn-ghost"
          onClick={onClose}
          disabled={deleteLabel.isPending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn-danger"
          disabled={deleteLabel.isPending}
          onClick={() => deleteLabel.mutate(label.id, { onSuccess: onClose })}
        >
          {deleteLabel.isPending ? "Removing…" : "Confirm remove"}
        </button>
      </div>
    </Modal>
  );
}
