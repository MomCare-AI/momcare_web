"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  CalendarDays,
  Droplet,
  House,
  IdCard,
  MapPin,
  Pause,
  Pencil,
  Phone,
  Play,
  RotateCcw,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

import { StaffFace } from "@/features/staff/components/StaffFace";
import { Face } from "@/shared/faces/Face";
import { formatDate } from "@/shared/lib/formatDateTime";
import { formatGestationalAge } from "@/shared/lib/gestation";
import { pregnancyTone, type PatientDetail, type Pregnancy } from "../types";
import { usePatientStatuses } from "../hooks/usePatients";
import { EditAddressModal, formatAddress } from "./EditAddressModal";
import { EditStatusesModal } from "./EditStatusesModal";
import { LogSessionModal } from "./LogSessionModal";
import { PatientStatusPills } from "./PatientStatusPills";

function ageFromDob(dob: string | null): string | null {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  let age = new Date().getFullYear() - birth.getFullYear();
  const notYetHadBirthday =
    new Date().getMonth() < birth.getMonth() ||
    (new Date().getMonth() === birth.getMonth() &&
      new Date().getDate() < birth.getDate());
  if (notYetHadBirthday) age -= 1;
  return `${Math.max(age, 0)} years`;
}

function formatClock(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

interface Props {
  patient: PatientDetail;
  current: Pregnancy | null;
  /** The live "time on this patient" timer — lifted up to the page itself
   *  so the page-level Back button can check `seconds > 0` and prompt for
   *  a note before navigating away, instead of losing unsaved time
   *  silently. This component still owns the ticking interval and the
   *  Play/Pause/Reset/Save controls; the page just needs to read/reset
   *  the count. */
  seconds: number;
  setSeconds: React.Dispatch<React.SetStateAction<number>>;
  running: boolean;
  setRunning: React.Dispatch<React.SetStateAction<boolean>>;
  /** Shows the Edit button that opens the statuses popup. Any hospital staff
   *  member may assign statuses; what they may remove is limited inside the
   *  popup itself. */
  canEditStatuses?: boolean;
  /** Shows the pencil that opens the address editor. */
  canEditAddress?: boolean;
  /** True once the page is scrolled well down: the detail rows fold away. */
  scrolled?: boolean;
}

/**
 * The persistent patient banner — mounted once above the tab strip (not
 * inside any `tab === "..."` branch), so its state, especially the live
 * timer below, survives switching tabs, matching the reference platform's
 * own always-visible side panel.
 *
 * Every field here is real data already on `PatientDetail`/`Pregnancy` —
 * nothing invented. Diagnosis/allergy tags, a second program's completion
 * bars, and Message/Call buttons are deliberately absent: MomCare has no
 * diagnosis list, no second program, and no messaging/calling
 * infrastructure at all, not even partially.
 */
export function PatientHeaderBanner({
  patient,
  current,
  seconds,
  setSeconds,
  running,
  setRunning,
  canEditStatuses = false,
  canEditAddress = false,
  scrolled = false,
}: Props) {
  const [showLogModal, setShowLogModal] = useState(false);
  const [editingStatuses, setEditingStatuses] = useState(false);
  const statusesQuery = usePatientStatuses(patient.id);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running, setSeconds]);

  const age = ageFromDob(patient.date_of_birth);
  const address = formatAddress(patient);
  const [editingAddress, setEditingAddress] = useState(false);
  const careTeam = [
    {
      role: "Provider",
      id: current?.provider,
      name: current?.provider_name,
    },
    {
      role: "Care manager",
      id: current?.care_manager,
      name: current?.care_manager_name,
    },
    { role: "Nurse", id: current?.nurse, name: current?.nurse_name },
  ].filter((person) => person.name);

  return (
    <section
      className="mc-person-card"
      data-collapsed={scrolled}
      aria-label="Patient"
    >
      <div className="mc-person-picture" aria-hidden>
        <Face
          id={patient.id}
          born={patient.date_of_birth}
          crop="bust"
          alive
          size={160}
        />
      </div>

      <div className="mc-person-main">
        <div className="mc-person-names">
          <h1 className="mc-person-title">{patient.full_name}</h1>
          {current && (
            <span className="mc-person-weeks">
              {current.gestational_age_weeks !== null &&
                `Week ${current.gestational_age_weeks}, `}
              {formatGestationalAge(current.gestational_age_display)}
            </span>
          )}
        </div>
        <div className="mc-person-states">
          {current && (
            <span
              className={`mc-badge mc-badge-${pregnancyTone(current.status)}`}
            >
              {current.status_display}
            </span>
          )}
          <PatientStatusPills
            statuses={statusesQuery.data ?? []}
            max={3}
            size="md"
          />
          {canEditStatuses && (
            <button
              type="button"
              className="mc-person-edit"
              onClick={() => setEditingStatuses(true)}
              aria-label="Edit statuses"
            >
              <Pencil size={15} strokeWidth={1.9} aria-hidden />
              Edit
            </button>
          )}
        </div>
        {careTeam.length > 0 && (
          <ul className="mc-person-team" aria-label="Care team">
            {careTeam.map((person) => (
              <li key={person.role}>
                <StaffFace staffId={person.id} size={38} />
                <span>
                  <b>{person.name}</b>
                  {person.role}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <dl className="mc-person-facts">
        {patient.date_of_birth && (
          <Fact icon={CalendarDays} label="Born" keep>
            {formatDate(patient.date_of_birth)}
            {age && `, ${age}`}
          </Fact>
        )}
        {patient.phone && (
          <Fact icon={Phone} label="Phone" keep>
            <a href={`tel:${patient.phone.replace(/\s+/g, "")}`}>
              {patient.phone}
            </a>
          </Fact>
        )}
        {(patient.mrn || patient.national_id) && (
          <Fact icon={IdCard} label="Record and ID">
            {[patient.mrn, patient.national_id].filter(Boolean).join(" · ")}
          </Fact>
        )}
        {patient.blood_group && (
          <Fact icon={Droplet} label="Blood group">
            {patient.blood_group}
          </Fact>
        )}
        {patient.location_name && (
          <Fact icon={MapPin} label="Location">
            {patient.location_name}
          </Fact>
        )}
        <Fact icon={UserPlus} label="Enrolled">
          {formatDate(patient.created_at)}
        </Fact>
        {(address || canEditAddress) && (
          <Fact icon={House} label="Address" wide>
            {address ?? "No address on file"}
            {canEditAddress && (
              <button
                type="button"
                className="mc-person-pencil"
                aria-label={address ? "Edit address" : "Add address"}
                title={address ? "Edit address" : "Add address"}
                onClick={() => setEditingAddress(true)}
              >
                <Pencil size={14} strokeWidth={1.9} aria-hidden />
              </button>
            )}
          </Fact>
        )}
      </dl>

      <div className="mc-person-timer">
        <span className="mc-person-timer-label">Time on this patient</span>
        <span
          className="mc-person-clock"
          role="timer"
          title="Saves as a logged contact on Notes"
        >
          {formatClock(seconds)}
        </span>
        <div className="mc-person-timer-actions">
          <button
            type="button"
            className="mc-person-round"
            data-main="true"
            aria-label={running ? "Pause timer" : "Start timer"}
            onClick={() => setRunning((r) => !r)}
          >
            {running ? (
              <Pause size={18} strokeWidth={2} aria-hidden />
            ) : (
              <Play size={18} strokeWidth={2} aria-hidden />
            )}
          </button>
          <button
            type="button"
            className="mc-person-round"
            aria-label="Reset timer"
            disabled={seconds === 0 && !running}
            onClick={() => {
              setRunning(false);
              setSeconds(0);
            }}
          >
            <RotateCcw size={17} strokeWidth={2} aria-hidden />
          </button>
          <button
            type="button"
            className="mc-person-save"
            disabled={seconds === 0}
            onClick={() => {
              setRunning(false);
              setShowLogModal(true);
            }}
          >
            Save
          </button>
        </div>
      </div>

      {canEditAddress && (
        <EditAddressModal
          open={editingAddress}
          onClose={() => setEditingAddress(false)}
          patient={patient}
        />
      )}

      <EditStatusesModal
        open={editingStatuses}
        onClose={() => setEditingStatuses(false)}
        patientId={patient.id}
        patientName={patient.full_name}
      />

      <LogSessionModal
        patientId={patient.id}
        patientLocationName={patient.location_name}
        open={showLogModal}
        onClose={() => setShowLogModal(false)}
        initialSeconds={seconds}
        onSaved={() => setSeconds(0)}
      />
    </section>
  );
}

/** One thing about her: an icon, what it is, and its value. The ones marked
 *  `keep` stay in sight when the card has folded up. */
function Fact({
  icon: Icon,
  label,
  keep = false,
  wide = false,
  children,
}: {
  icon: LucideIcon;
  label: string;
  keep?: boolean;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="mc-fact" data-keep={keep} data-wide={wide}>
      <Icon size={18} strokeWidth={1.8} aria-hidden />
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
