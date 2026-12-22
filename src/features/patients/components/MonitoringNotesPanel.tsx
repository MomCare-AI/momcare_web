"use client";

import { type ReactNode, useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  AlertCircle,
  Clock,
  Pencil,
  PhoneCall,
  PhoneMissed,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

import { usePortal } from "@/app/(portal)/dashboard/portal";
import { NoteDeleteModal } from "@/features/monitoring-notes/components/NoteDeleteModal";
import { NoteEditModal } from "@/features/monitoring-notes/components/NoteEditModal";
import { SessionEditModal } from "@/features/monitoring-notes/components/SessionEditModal";
import {
  useClinicalTags,
  useDeleteNote,
  useDeleteSession,
  usePatientMonitoring,
  useSearchPatientNotes,
} from "@/features/monitoring-notes/hooks/useMonitoringNotes";
import type {
  MonitoringNote,
  MonitoringSession,
  TimelineEntry,
} from "@/features/monitoring-notes/types";
import { StaffFace } from "@/features/staff/components/StaffFace";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/ActionMenu";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";
import { Modal } from "@/shared/ui/Modal";
import { SelectField } from "@/shared/ui/SelectField";
import { LogSessionModal } from "./LogSessionModal";
import { byDay, timeOf } from "../recordCounts";
import s from "./notes.module.css";

/** ~350ms after the last keystroke, not on every keystroke. */
function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

export function MonitoringNotesPanel({
  patientId,
  patientLocationName,
}: {
  patientId: string;
  patientLocationName?: string;
}) {
  const { user, isHospitalAdmin } = usePortal();
  const [showLogModal, setShowLogModal] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [tagFilter, setTagFilter] = useState("");

  const debouncedSearch = useDebouncedValue(searchText, 350);
  // A tag-only filter (no typed text) activates search mode on its own.
  const searchActive = Boolean(debouncedSearch.trim() || tagFilter);

  const timeline = usePatientMonitoring(patientId);
  const searchResults = useSearchPatientNotes(patientId, {
    search: debouncedSearch.trim(),
    tagId: tagFilter,
  });
  const tagsQuery = useClinicalTags();

  const canEdit = (addedById: string) =>
    isHospitalAdmin || addedById === user.id;

  const entries = timeline.data?.results ?? [];
  const count = timeline.data?.count ?? entries.length;
  // Calls she answered and voicemails are counted only when every entry of
  // the month is here, so a second page can never make the figure wrong.
  const whole = timeline.isSuccess && entries.length >= count;
  const reached = entries.filter((e) => e.note?.two_way_communication).length;
  const voicemail = entries.filter((e) => e.note?.left_voicemail).length;
  const monthName = timeline.data
    ? new Date(timeline.data.year, timeline.data.month - 1).toLocaleDateString(
        "en-GB",
        { month: "long", year: "numeric" }
      )
    : "This month";

  return (
    <section className={s.panel}>
      <header className={s.head}>
        <div>
          <h2>Clinical notes</h2>
          <p>
            Calls, chart reviews and follow-ups, kept apart from the readings a
            device sends on its own.
          </p>
        </div>
        <button className="mc-btn" onClick={() => setShowLogModal(true)}>
          <Plus size={16} strokeWidth={2} aria-hidden />
          Add Note
        </button>
      </header>

      {timeline.isSuccess && (
        <dl className={s.month} aria-label={`${monthName} so far`}>
          <div className={s.monthName}>
            <dt>Month</dt>
            <dd>{monthName}</dd>
          </div>
          <div>
            <dt>Contacts</dt>
            <dd className="mc-kpi-number">{count}</dd>
          </div>
          <div>
            <dt>Time spent</dt>
            <dd>{timeline.data.totals.total_formatted || "0m 0s"}</dd>
          </div>
          {whole && (
            <>
              <div>
                <dt>She answered</dt>
                <dd className="mc-kpi-number">{reached}</dd>
              </div>
              <div>
                <dt>Voicemails</dt>
                <dd className="mc-kpi-number">{voicemail}</dd>
              </div>
            </>
          )}
        </dl>
      )}

      <div className={s.find}>
        <label className={s.search}>
          <Search size={17} strokeWidth={1.9} aria-hidden />
          <input
            maxLength={100}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search notes, tags, authors"
            aria-label="Search notes"
          />
        </label>
        {tagsQuery.data && tagsQuery.data.results.length > 0 && (
          <SelectField
            className="mc-input"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            aria-label="Filter by tag"
          >
            <option value="">Any tag</option>
            {tagsQuery.data.results.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name}
              </option>
            ))}
          </SelectField>
        )}
      </div>

      {searchActive ? (
        <SearchResults
          patientId={patientId}
          query={searchResults}
          canEdit={canEdit}
        />
      ) : (
        <>
          {timeline.isPending && (
            <Loader kind="chat" label="Opening her notes" />
          )}

          {timeline.isError && (
            <EmptyState
              icon={<AlertCircle size={20} strokeWidth={1.9} aria-hidden />}
              title="Couldn't load the contact log"
              text="This is a problem reaching the server, not an empty month. Refresh to try again."
            />
          )}

          {timeline.isSuccess &&
            (entries.length === 0 ? (
              <EmptyState
                title="Nothing logged this month"
                text="Calls, chart reviews and follow-ups you record will show up here."
              />
            ) : (
              <ol className={s.days}>
                {byDay(entries, (e) => e.recorded_at).map(({ day, items }) => (
                  <li key={day}>
                    <h3 className={s.day}>{day}</h3>
                    <ol className={s.thread}>
                      {items.map((entry, index) => (
                        <TimelineRow
                          key={`${entry.session?.id ?? "n"}-${entry.note?.id ?? "s"}-${index}`}
                          entry={entry}
                          patientId={patientId}
                          canEdit={canEdit}
                        />
                      ))}
                    </ol>
                  </li>
                ))}
              </ol>
            ))}
        </>
      )}

      <LogSessionModal
        patientId={patientId}
        patientLocationName={patientLocationName}
        open={showLogModal}
        onClose={() => setShowLogModal(false)}
      />
    </section>
  );
}

function SearchResults({
  patientId,
  query,
  canEdit,
}: {
  patientId: string;
  query: ReturnType<typeof useSearchPatientNotes>;
  canEdit: (addedById: string) => boolean;
}) {
  const notes = query.data?.results ?? [];

  if (query.isPending) {
    return <Loader kind="chat" label="Searching her notes" />;
  }

  if (query.isError) {
    return (
      <EmptyState
        icon={<AlertCircle size={20} strokeWidth={1.9} aria-hidden />}
        title="Couldn't search notes"
        text="This is a problem reaching the server, not an empty result. Try again."
      />
    );
  }

  if (notes.length === 0) {
    return (
      <EmptyState
        title="No matching notes"
        text="Try a different word, or clear the tag filter."
      />
    );
  }

  return (
    <>
      <p className={s.found}>
        {notes.length} matching {notes.length === 1 ? "note" : "notes"}
      </p>
      <ol className={s.thread}>
        {notes.map((note) => (
          <SearchResultRow
            key={note.id}
            patientId={patientId}
            note={note}
            canEdit={canEdit(note.added_by)}
          />
        ))}
      </ol>
    </>
  );
}

function SearchResultRow({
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

  // Cards ease in, unless the reader has asked for less motion.
  const reduceMotion = useReducedMotion();

  return (
    <motion.li
      className={s.entry}
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Who userId={note.added_by} name={note.added_by_name} />
      <div className={s.bubble}>
        <div className={s.top}>
          <b>{note.added_by_name}</b>
          <time dateTime={note.recorded_at}>
            {formatDateTime(note.recorded_at)}
          </time>
          {canEdit && (
            <span className={s.menu}>
              <ActionMenu label="Note actions">
                <ActionMenuItem
                  icon={<Pencil size={13} strokeWidth={2} aria-hidden />}
                  label="Edit"
                  onClick={() => setShowEdit(true)}
                />
                <ActionMenuItem
                  icon={<Trash2 size={13} strokeWidth={2} aria-hidden />}
                  label="Delete"
                  danger
                  onClick={() => setShowDelete(true)}
                />
              </ActionMenu>
            </span>
          )}
        </div>
        <TruncatedNoteText text={note.note} />
        <Marks note={note} />
      </div>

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
    </motion.li>
  );
}

/** The writer's character, or their initials' circle while staff load. */
function Who({ userId, name }: { userId: string; name: string }) {
  return (
    <span className={s.who} title={name}>
      <StaffFace userId={userId} size={44} />
    </span>
  );
}

/** Whether she was reached, and the note's tags. */
function Marks({
  note,
  session,
  sessionButton,
}: {
  note: MonitoringNote | null;
  session?: MonitoringSession | null;
  sessionButton?: (label: string) => ReactNode;
}) {
  const duration = session ? formatDuration(session.duration_seconds) : null;
  const reachedHer = note?.two_way_communication;
  const voicemail = note?.left_voicemail;
  if (!duration && !reachedHer && !voicemail && !note?.tags.length) return null;
  return (
    <div className={s.marks}>
      {duration &&
        (sessionButton ? (
          sessionButton(duration)
        ) : (
          <span className={s.time}>
            <Clock size={14} strokeWidth={2} aria-hidden />
            {duration}
          </span>
        ))}
      {(reachedHer || voicemail) && (
        <span className={s.call} data-reached={Boolean(reachedHer)}>
          {voicemail ? (
            <PhoneMissed size={14} strokeWidth={2} aria-hidden />
          ) : (
            <PhoneCall size={14} strokeWidth={2} aria-hidden />
          )}
          {voicemail ? "Left voicemail" : "Reached her"}
        </span>
      )}
      {note?.tags.map((tag) => (
        <span key={tag.id} className={s.tag}>
          {tag.name}
        </span>
      ))}
    </div>
  );
}

function formatDuration(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const sec = totalSeconds % 60;
  return sec > 0 ? `${m}m ${sec}s` : `${m} min`;
}

const NOTE_TRUNCATE_LENGTH = 220;

/** A long note collapses to a few lines with an inline "Show more", so a
 *  detailed clinical note does not push the rest of the month away. */
function TruncatedNoteText({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const long = text.length > NOTE_TRUNCATE_LENGTH;

  return (
    <p className={s.text}>
      {expanded || !long ? text : `${text.slice(0, NOTE_TRUNCATE_LENGTH)}…`}
      {long && (
        <button
          type="button"
          className="mc-link"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </p>
  );
}

/**
 * One row per timeline entry. A combined "log a contact" can carry a session
 * (duration) and/or a note (text/tags) together. There is one Edit action per
 * row: it opens the note editor when a note exists, and the duration itself is
 * a small button opening the session editor whenever a session is attached.
 * One Delete action removes whichever of the two this entry has, behind one
 * confirm popup.
 */
function TimelineRow({
  entry,
  patientId,
  canEdit,
}: {
  entry: TimelineEntry;
  patientId: string;
  canEdit: (addedById: string) => boolean;
}) {
  const { session, note } = entry;
  const person = session?.added_by_name || note?.added_by_name || "";
  const [showSessionEdit, setShowSessionEdit] = useState(false);
  const [showNoteEdit, setShowNoteEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const owner = note ?? session;
  const rowCanEdit = Boolean(owner && canEdit(owner.added_by));

  // Cards ease in, unless the reader has asked for less motion.
  const reduceMotion = useReducedMotion();

  return (
    <motion.li
      className={s.entry}
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Who userId={owner?.added_by ?? ""} name={person} />
      <div className={s.bubble} data-plain={!note}>
        <div className={s.top}>
          <b>{person}</b>
          <time dateTime={entry.recorded_at}>{timeOf(entry.recorded_at)}</time>
          {rowCanEdit && (
            <span className={s.menu}>
              <ActionMenu label="Entry actions">
                {note && (
                  <ActionMenuItem
                    icon={<Pencil size={13} strokeWidth={2} aria-hidden />}
                    label="Edit"
                    onClick={() => setShowNoteEdit(true)}
                  />
                )}
                <ActionMenuItem
                  icon={<Trash2 size={13} strokeWidth={2} aria-hidden />}
                  label="Delete"
                  danger
                  onClick={() => setShowDelete(true)}
                />
              </ActionMenu>
            </span>
          )}
        </div>
        {note ? (
          <TruncatedNoteText text={note.note} />
        ) : (
          <p className={s.text} data-quiet>
            Contact logged, no note written.
          </p>
        )}
        <Marks
          note={note}
          session={session}
          sessionButton={
            rowCanEdit
              ? (label) => (
                  <button
                    type="button"
                    className={s.time}
                    title="Edit duration"
                    onClick={() => setShowSessionEdit(true)}
                  >
                    <Clock size={14} strokeWidth={2} aria-hidden />
                    {label}
                  </button>
                )
              : undefined
          }
        />
      </div>

      {session && (
        <SessionEditModal
          patientId={patientId}
          session={session}
          open={showSessionEdit}
          onClose={() => setShowSessionEdit(false)}
        />
      )}
      {note && (
        <NoteEditModal
          patientId={patientId}
          note={note}
          open={showNoteEdit}
          onClose={() => setShowNoteEdit(false)}
        />
      )}
      <EntryDeleteModal
        patientId={patientId}
        session={session}
        note={note}
        recordedAt={entry.recorded_at}
        personName={person}
        open={showDelete}
        onClose={() => setShowDelete(false)}
      />
    </motion.li>
  );
}

/**
 * One confirm popup for a timeline row's Delete action — removes whichever
 * of the session/note the entry actually carries (a combined "log a
 * contact" can have both, and both belong to the one entry a reader sees on
 * screen, so one confirm should clear the whole row rather than leaving a
 * dangling half behind).
 */
function EntryDeleteModal({
  patientId,
  session,
  note,
  recordedAt,
  personName,
  open,
  onClose,
}: {
  patientId: string;
  session: MonitoringSession | null;
  note: MonitoringNote | null;
  recordedAt: string;
  personName: string;
  open: boolean;
  onClose: () => void;
}) {
  const delSession = useDeleteSession(patientId);
  const delNote = useDeleteNote(patientId);
  const pending = delSession.isPending || delNote.isPending;
  const error = delSession.error ?? delNote.error;

  const confirm = async () => {
    if (session) await delSession.mutateAsync(session.id);
    if (note) await delNote.mutateAsync(note.id);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Delete entry"
      subtitle="This action can't be undone"
      icon={<Trash2 size={17} strokeWidth={2} aria-hidden />}
      tinted
    >
      <p className="mc-hint" style={{ margin: 0 }}>
        The entry by <strong>{personName || "this staff member"}</strong> from{" "}
        <strong>{formatDateTime(recordedAt)}</strong> will be permanently
        removed from this patient&apos;s record.
      </p>

      {error && (
        <p className="mc-alert mc-alert-error" style={{ marginTop: 12 }}>
          {error instanceof Error
            ? error.message
            : "Could not delete this entry."}
        </p>
      )}

      <div
        style={{
          background: "var(--c-teal-wash)",
          margin: "20px -20px -20px",
          padding: "14px 20px",
          borderTop: "1px solid var(--c-border-soft)",
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 10,
        }}
      >
        <button
          type="button"
          className="mc-btn-ghost"
          onClick={onClose}
          disabled={pending}
        >
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          style={{ background: "var(--c-high)" }}
          disabled={pending}
          onClick={confirm}
        >
          <Trash2 size={14} strokeWidth={2} aria-hidden />
          {pending ? "Deleting…" : "Delete"}
        </button>
      </div>
    </Modal>
  );
}
