"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { usePortal } from "@/app/(portal)/dashboard/portal";
import { usePatientMonitoring } from "@/features/monitoring-notes/hooks/useMonitoringNotes";
import { NoteDeleteModal } from "@/features/monitoring-notes/components/NoteDeleteModal";
import { NoteEditModal } from "@/features/monitoring-notes/components/NoteEditModal";
import { SessionDeleteModal } from "@/features/monitoring-notes/components/SessionDeleteModal";
import { SessionEditModal } from "@/features/monitoring-notes/components/SessionEditModal";
import type {
  MonitoringNote,
  MonitoringSession,
} from "@/features/monitoring-notes/types";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { StaffFace } from "@/features/staff/components/StaffFace";
import { Loader } from "@/shared/ui/Loader";
import { TintedIconButton } from "@/shared/ui/TintedIconButton";
import { LogSessionModal } from "./LogSessionModal";
import s from "./overview.module.css";

interface Props {
  patientId: string;
  patientLocationName?: string;
  onOpenNotes: () => void;
}

/**
 * "Recent Notes" and "Monitoring Sessions" — split into two cards matching
 * the reference platform's own Overview layout, both reading the same
 * combined `usePatientMonitoring` timeline MomCare already fetches (see
 * backend CLAUDE.md's `core/monitoring` row: MomCare deliberately merges
 * sessions and notes into one model pair, unlike the reference's split).
 * "Add" and "View all" jump to the existing Notes tab rather than
 * duplicating its full create/edit/delete form here a second time — one
 * real place to log a contact, not two copies to keep in sync.
 * A single combined monthly total is shown, not an RPM/CCM split — MomCare
 * runs one programme, so there is nothing to split.
 */
export function RecentActivityCards({
  patientId,
  patientLocationName,
  onOpenNotes,
}: Props) {
  const { user, isHospitalAdmin } = usePortal();
  const monitoringQuery = usePatientMonitoring(patientId);
  const entries = monitoringQuery.data?.results ?? [];
  const notes = entries.filter((e) => e.note).slice(0, 5);
  const sessions = entries.filter((e) => e.session).slice(0, 5);
  const totalFormatted = monitoringQuery.data?.totals.total_formatted;
  const [showLogModal, setShowLogModal] = useState(false);

  const canEdit = (addedById: string) =>
    isHospitalAdmin || addedById === user.id;

  // An error must not read as "nothing was written".
  const problem = monitoringQuery.isError ? "This could not be loaded." : null;

  return (
    <div className="mc-charts">
      <section className={`mc-chart ${s.notes}`} aria-label="Recent notes">
        <div className="mc-chart-head">
          <h2 className="mc-chart-title">
            Recent notes
            {notes.length > 0 && (
              <span className="mc-chart-count">{notes.length}</span>
            )}
          </h2>
          <div className={s.actions}>
            <button className="mc-btn-ghost mc-btn-sm" onClick={onOpenNotes}>
              View all
            </button>
            <button
              className="mc-btn mc-btn-sm"
              onClick={() => setShowLogModal(true)}
            >
              <Plus size={15} strokeWidth={2} aria-hidden />
              Add note
            </button>
          </div>
        </div>
        {monitoringQuery.isPending ? (
          <Loader kind="chat" size="sm" label="Loading notes" />
        ) : notes.length === 0 ? (
          <p className="mc-chart-empty">
            {problem ?? "Nobody has written a note this month."}
          </p>
        ) : (
          <ul className={s.noteList}>
            {notes.map(({ note }) => (
              <NoteRow
                key={note!.id}
                patientId={patientId}
                note={note!}
                canEdit={canEdit(note!.added_by)}
              />
            ))}
          </ul>
        )}
      </section>

      <section
        className={`mc-chart ${s.sessions}`}
        aria-label="Monitoring time"
      >
        <div className="mc-chart-head">
          <h2 className="mc-chart-title">Monitoring time</h2>
          <div className={s.actions}>
            <button className="mc-btn-ghost mc-btn-sm" onClick={onOpenNotes}>
              View all
            </button>
            <button
              className="mc-btn mc-btn-sm"
              onClick={() => setShowLogModal(true)}
            >
              <Plus size={15} strokeWidth={2} aria-hidden />
              Add session
            </button>
          </div>
        </div>
        {totalFormatted && (
          <p className={s.total}>
            <b className="mc-kpi-number">{totalFormatted}</b> this month
          </p>
        )}
        {monitoringQuery.isPending ? (
          <Loader kind="report" size="sm" label="Loading sessions" />
        ) : sessions.length === 0 ? (
          <p className="mc-chart-empty">
            {problem ?? "No time was logged this month."}
          </p>
        ) : (
          <ul className="mc-feed">
            {sessions.map(({ session }) => (
              <SessionRow
                key={session!.id}
                patientId={patientId}
                session={session!}
                canEdit={canEdit(session!.added_by)}
              />
            ))}
          </ul>
        )}
      </section>

      <LogSessionModal
        patientId={patientId}
        patientLocationName={patientLocationName}
        open={showLogModal}
        onClose={() => setShowLogModal(false)}
      />
    </div>
  );
}

function NoteRow({
  patientId,
  note,
  canEdit,
}: {
  patientId: string;
  note: MonitoringNote;
  canEdit: boolean;
}) {
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  return (
    <li className={s.note}>
      <StaffFace userId={note.added_by} size={42} />
      <div>
        <p className={s.noteBy}>
          <b>{note.added_by_name}</b> {formatDateTime(note.recorded_at)}
        </p>
        <p className={s.noteText}>{note.note}</p>
        {note.tags.length > 0 && (
          <ul className={s.tags} aria-label="Tags">
            {note.tags.map((tag) => (
              <li key={tag.id}>{tag.name}</li>
            ))}
          </ul>
        )}
      </div>
      {canEdit && (
        <RowButtons
          what="note"
          onEdit={() => setShowEdit(true)}
          onDelete={() => setShowDelete(true)}
        />
      )}
      <NoteEditModal
        patientId={patientId}
        note={note}
        open={showEdit}
        onClose={() => setShowEdit(false)}
      />
      <NoteDeleteModal
        patientId={patientId}
        note={note}
        open={showDelete}
        onClose={() => setShowDelete(false)}
      />
    </li>
  );
}

function RowButtons({
  what,
  onEdit,
  onDelete,
}: {
  what: "note" | "session";
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <span className={s.rowButtons}>
      <TintedIconButton
        icon={<Pencil size={15} strokeWidth={1.9} aria-hidden />}
        tone="brand"
        label={`Edit ${what}`}
        onClick={onEdit}
      />
      <TintedIconButton
        icon={<Trash2 size={15} strokeWidth={1.9} aria-hidden />}
        tone="danger"
        label={`Delete ${what}`}
        onClick={onDelete}
      />
    </span>
  );
}

function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function SessionRow({
  patientId,
  session,
  canEdit,
}: {
  patientId: string;
  session: MonitoringSession;
  canEdit: boolean;
}) {
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  return (
    <li className="mc-feed-row">
      <StaffFace userId={session.added_by} size={42} />
      <span className="mc-feed-text">
        <b>{session.added_by_name}</b>
        <span>{formatDateTime(session.recorded_at)}</span>
      </span>
      <b className={s.duration}>{formatDuration(session.duration_seconds)}</b>
      {canEdit && (
        <RowButtons
          what="session"
          onEdit={() => setShowEdit(true)}
          onDelete={() => setShowDelete(true)}
        />
      )}
      <SessionEditModal
        patientId={patientId}
        session={session}
        open={showEdit}
        onClose={() => setShowEdit(false)}
      />
      <SessionDeleteModal
        patientId={patientId}
        session={session}
        open={showDelete}
        onClose={() => setShowDelete(false)}
      />
    </li>
  );
}
