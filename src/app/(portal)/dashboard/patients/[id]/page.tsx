"use client";

import { use, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";

import { SessionExpiredError } from "@/core/api/authFetch";
import {
  useClinicians,
  usePatient,
  usePregnancies,
  useUpdatePatient,
  useUpdatePregnancy,
} from "@/features/patients/hooks/usePatients";
import {
  pregnancyTone,
  type PatientDetail,
  type Pregnancy,
} from "@/features/patients/types";
import { useSecondaryProviders } from "@/features/secondary-providers/hooks/useSecondaryProviders";
import { formatDate } from "@/shared/lib/formatDateTime";
import { PatientAppointmentsPanel } from "@/features/appointments/components/PatientAppointmentsPanel";
import { AdherencePanel } from "@/features/adherence/components/AdherencePanel";
import { InstructionsPanel } from "@/features/instructions/components/InstructionsPanel";
import { RemindersPanel } from "@/features/reminders/components/RemindersPanel";
import { PostnatalPanel } from "@/features/postnatal/components/PostnatalPanel";
import { MentalHealthPanel } from "@/features/mental-health/components/MentalHealthPanel";
import { PrintoutsPanel } from "@/features/printouts/components/PrintoutsPanel";
import { NutritionPanel } from "@/features/nutrition/components/NutritionPanel";
import { CompanionPanel } from "@/features/companion/components/CompanionPanel";
import { ConsentsAndContactsTab } from "@/features/patient-record/components/ConsentsAndContactsTab";
import {
  DeactivateButton,
  InactiveNotice,
} from "@/features/patient-record/components/ActiveControl";
import { RequestAmbulanceButton } from "@/features/hospital-emergencies/components/RequestAmbulance";
import { VisitsPanel } from "@/features/visits/components/VisitsPanel";
import { RequestTransferModal } from "@/features/transfers/components/TransferModals";
import { SymptomReportsList } from "@/features/symptoms/components/SymptomReportsList";
import { PatientLabsPanel } from "@/features/labs/components/PatientLabsPanel";
import { ExitNoteModal } from "@/features/patients/components/ExitNoteModal";
import { PatientDetailSkeleton } from "@/features/patients/components/PatientDetailSkeleton";
import { PatientHeaderBanner } from "@/features/patients/components/PatientHeaderBanner";
import { PatientStickyHeader } from "@/features/patients/components/PatientStickyHeader";
import { PatientOverviewSnapshot } from "@/features/patients/components/PatientOverviewSnapshot";
import { RecentActivityCards } from "@/features/patients/components/RecentActivityCards";
import { RiskHistoryEditor } from "@/features/patients/components/RiskHistoryEditor";
import { PatientQueueNav } from "@/features/patients/components/PatientQueueNav";
import {
  parseQueue,
  queuePosition,
  readQueueRaw,
  subscribeQueue,
} from "@/features/patients/patientQueue";
import { BackButton } from "@/shared/ui/BackButton";
import { EmptyState } from "@/shared/ui/EmptyState";
import { usePortal } from "../../portal";
import { usePageTitle } from "@/hooks/usePageTitle";
import { formatGestationalAge } from "@/shared/lib/gestation";

// Lazy-loaded: the patient detail route was shipping ~850KB of JS (2-3x
// every other route) because these four tab panels were statically
// imported even though only the active tab's panel is ever rendered — the
// `{tab === "..." && <Panel/>}` guard below only controls *rendering*, not
// *bundling*, so all four shipped on every visit regardless of which tab
// (if any) got opened. Readings alone pulls in the recharts-based
// VitalsChart, the single largest piece of this. Overview's own
// components stay static imports below since Overview is the default tab
// shown immediately — lazy-loading it would only add a loading flicker to
// the very first thing a clinician sees, with no bundle-size win (its code
// has to load either way).
const PatientReadingsPanel = dynamic(() =>
  import("@/features/patients/components/PatientReadingsPanel").then(
    (m) => m.PatientReadingsPanel
  )
);
const MonitoringNotesPanel = dynamic(() =>
  import("@/features/patients/components/MonitoringNotesPanel").then(
    (m) => m.MonitoringNotesPanel
  )
);
const PatientDevicesPanel = dynamic(() =>
  import("@/features/patients/components/PatientDevicesPanel").then(
    (m) => m.PatientDevicesPanel
  )
);
const PatientDocumentsPanel = dynamic(() =>
  import("@/features/patients/components/PatientDocumentsPanel").then(
    (m) => m.PatientDocumentsPanel
  )
);

const CarePlanPanel = dynamic(() =>
  import("@/features/care-plans/components/CarePlanPanel").then(
    (m) => m.CarePlanPanel
  )
);
const DataBoundsEditor = dynamic(() =>
  import("@/features/data-bounds/components/DataBoundsEditor").then(
    (m) => m.DataBoundsEditor
  )
);
const RiskPanel = dynamic(() =>
  import("@/features/monitoring/components/RiskPanel").then((m) => m.RiskPanel)
);

type Tab =
  | "overview"
  | "readings"
  | "risk"
  | "pregnancy"
  | "visits"
  | "reminders"
  | "postnatal"
  | "mood"
  | "printouts"
  | "careplan"
  | "notes"
  | "devices"
  | "documents"
  | "consents"
  | "labs"
  | "appointments"
  | "symptoms"
  | "medicines"
  | "nutrition"
  | "companion"
  | "instructions"
  | "history";

const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "readings", label: "Readings" },
  { id: "risk", label: "Risk" },
  { id: "pregnancy", label: "Pregnancy" },
  { id: "visits", label: "Visits" },
  { id: "reminders", label: "Reminders" },
  { id: "postnatal", label: "Birth & postnatal" },
  { id: "mood", label: "Mood screening" },
  { id: "printouts", label: "Printouts" },
  { id: "careplan", label: "Care Plan" },
  { id: "notes", label: "Clinical Notes" },
  { id: "devices", label: "Devices" },
  { id: "documents", label: "Documents" },
  { id: "consents", label: "Consents & contacts" },
  { id: "labs", label: "Lab reports" },
  { id: "appointments", label: "Appointments" },
  { id: "symptoms", label: "Symptoms" },
  { id: "medicines", label: "Medicines" },
  { id: "nutrition", label: "Food log" },
  { id: "companion", label: "Birth plan & logs" },
  { id: "instructions", label: "Instructions" },
  { id: "history", label: "History" },
];

export default function PatientProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  // Keyed by patient, so stepping to the next one starts clean: the live
  // timer, the open tab and every form are those of the new patient.
  return <PatientProfile key={id} id={id} />;
}

function PatientProfile({ id }: { id: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const justEnrolled = searchParams.get("enrolled") === "1";
  const requestedTab = searchParams.get("tab");
  const { org, user, isClinician, isHospitalAdmin } = usePortal();

  // A link can open the page on a given tab (the care-plan lists do).
  const [tab, setTab] = useState<Tab>(
    TABS.some((t) => t.id === requestedTab) ? (requestedTab as Tab) : "overview"
  );
  // The header's live "time on this patient" timer, lifted up here so the
  // Back button can prompt to log it before navigating away instead of
  // silently losing unsaved time.
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(true);
  const [showExitModal, setShowExitModal] = useState(false);
  const [transferring, setTransferring] = useState(false);
  // Where the exit prompt is heading once it is done. Null means plain Back.
  const [pendingPatientId, setPendingPatientId] = useState<string | null>(null);

  // The list this record was opened from (set by the patient list on click).
  const queueRaw = useSyncExternalStore(
    subscribeQueue,
    readQueueRaw,
    () => null
  );
  const queue = queuePosition(parseQueue(queueRaw), id);

  const goToPatient = (patientId: string) => {
    if (timerSeconds > 0) {
      setPendingPatientId(patientId);
      setShowExitModal(true);
      return;
    }
    router.replace(`/dashboard/patients/${patientId}`);
  };

  const patientQuery = usePatient(id);
  const pregnancyQuery = usePregnancies(id);

  const patient = patientQuery.data;
  const pregnancies = pregnancyQuery.data ?? [];
  const error = patientQuery.error ?? pregnancyQuery.error;

  usePageTitle(patient?.full_name ?? "Patient");

  useEffect(() => {
    if (error instanceof SessionExpiredError)
      router.replace("/login?expired=1");
  }, [error, router]);

  if (patientQuery.isPending) return <PatientDetailSkeleton />;

  if (error || !patient) {
    return (
      <>
        <Link href="/dashboard/patients" className="mc-link">
          <ArrowLeft size={14} strokeWidth={2} aria-hidden /> Patients
        </Link>
        <p className="mc-alert mc-alert-error" style={{ marginTop: 16 }}>
          <AlertCircle size={15} strokeWidth={2} aria-hidden />
          {error instanceof Error ? error.message : "Patient not found."}
        </p>
      </>
    );
  }

  const current = patient.current_pregnancy;
  // The birth and postnatal tab also reads an episode that has ended: her latest, the open one first.
  const episode =
    current ??
    [...pregnancies].sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    )[0] ??
    null;
  // A convenience for showing/hiding the edit form — the server re-checks
  // whoever actually submits the PATCH, this only decides what's worth
  // putting on screen. Matches who can set these fields at enrollment.
  const canManageCareTeam = isHospitalAdmin || isClinician;
  // The server lets the hospital admin and care managers take a patient off the roster and bring her back.
  const canManageRoster = isHospitalAdmin || user.role_code === "care_manager";

  return (
    <>
      <div
        className="mc-head"
        style={{
          marginBottom: 14,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          // Wrap, so the buttons drop below "Back" on a phone instead of
          // pushing the whole page wider than the screen.
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <BackButton
          onBeforeBack={() => {
            if (timerSeconds > 0) {
              setPendingPatientId(null);
              setShowExitModal(true);
              return false;
            }
          }}
        />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            minWidth: 0,
          }}
        >
          {patient.is_active && (
            <RequestAmbulanceButton
              patientId={patient.id}
              name={patient.full_name}
            />
          )}
          {canManageRoster && patient.is_active && (
            <DeactivateButton patientId={patient.id} name={patient.full_name} />
          )}
          {(isHospitalAdmin || user.role_code === "care_manager") && (
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              onClick={() => setTransferring(true)}
            >
              Transfer to another hospital
            </button>
          )}
          {queue && queue.total > 1 && (
            <PatientQueueNav position={queue} onGo={goToPatient} />
          )}
        </div>
      </div>
      {transferring && (
        <RequestTransferModal
          patient={{ id: patient.id, name: patient.full_name }}
          ownOrganizationId={org.id}
          onClose={() => setTransferring(false)}
        />
      )}

      <ExitNoteModal
        patientId={patient.id}
        open={showExitModal}
        seconds={timerSeconds}
        onCancel={() => {
          setShowExitModal(false);
          setPendingPatientId(null);
        }}
        onDone={() => {
          setTimerSeconds(0);
          setShowExitModal(false);
          if (pendingPatientId) {
            router.replace(`/dashboard/patients/${pendingPatientId}`);
          } else {
            router.back();
          }
        }}
      />

      {!patient.is_active && (
        <InactiveNotice patientId={patient.id} canManage={canManageRoster} />
      )}

      {justEnrolled && (
        <p className="mc-alert mc-alert-success" style={{ marginBottom: 16 }}>
          <CheckCircle2 size={15} strokeWidth={2} aria-hidden />
          {patient.full_name} enrolled — medical record number{" "}
          <strong>{patient.mrn}</strong>.
        </p>
      )}

      {/* An unassigned — or departed — provider is a silent failure: the record
          looks complete, but nobody is accountable and her alerts would have
          nowhere to go. It has to be visible on the patient's own screen. */}
      {current && !current.has_responsible_clinician && (
        <p className="mc-alert mc-alert-notice">
          <AlertTriangle size={15} strokeWidth={2} aria-hidden />
          {current.provider
            ? `${current.provider_name || "The assigned provider"} is no longer active at this hospital, so nobody is currently responsible for this pregnancy. Assign a replacement.`
            : "No provider is responsible for this pregnancy. Assign one so alerts have somewhere to go."}
        </p>
      )}

      <PatientStickyHeader>
        {(collapsed) => (
          <>
            <PatientHeaderBanner
              patient={patient}
              current={current}
              seconds={timerSeconds}
              setSeconds={setTimerSeconds}
              running={timerRunning}
              setRunning={setTimerRunning}
              canEditStatuses={canManageCareTeam}
              canEditAddress={canManageCareTeam}
              scrolled={collapsed}
            />

            <div className="mc-subnav">
              <nav className="mc-subnav-tabs" aria-label="Patient sections">
                {TABS.filter((t) => t.id !== "mood" || isClinician).map((t) => (
                  <button
                    key={t.id}
                    className="mc-subnav-tab"
                    aria-current={tab === t.id ? "page" : undefined}
                    onClick={() => setTab(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </nav>

              <div className="mc-subnav-aside" />
            </div>
          </>
        )}
      </PatientStickyHeader>

      {tab === "overview" && (
        <>
          <PatientOverviewSnapshot
            patientId={patient.id}
            pregnancyId={current?.id ?? null}
            onViewReadings={() => setTab("readings")}
          />

          <RecentActivityCards
            patientId={patient.id}
            patientLocationName={patient.location_name}
            onOpenNotes={() => setTab("notes")}
          />
        </>
      )}

      {tab === "readings" &&
        (current ? (
          <PatientReadingsPanel
            patientId={patient.id}
            patientLocationName={patient.location_name}
            pregnancyId={current.id}
            patientName={patient.full_name}
          />
        ) : (
          <div className="mc-card">
            <EmptyState
              title="No active pregnancy"
              text="Readings need an active pregnancy to attach to."
            />
          </div>
        ))}

      {tab === "risk" &&
        (current ? (
          <>
            <RiskPanel pregnancyId={current.id} canVerify={isClinician} />
            <DataBoundsEditor
              scope={{ level: "patient", id }}
              canEdit={isClinician || isHospitalAdmin}
              title="Normal ranges for this patient"
            />
          </>
        ) : (
          <div className="mc-card">
            <EmptyState
              title="No active pregnancy"
              text="Risk is assessed from readings on an active pregnancy."
            />
          </div>
        ))}

      {tab === "pregnancy" &&
        (current ? (
          <>
            <CareTeamEditor
              key={`team-${current.updated_at}`}
              patientId={patient.id}
              pregnancy={current}
              canWrite={canManageCareTeam}
            />
            <RiskHistoryEditor
              key={`risk-${current.updated_at}`}
              patientId={patient.id}
              pregnancy={current}
              canWrite={canManageCareTeam}
            />
          </>
        ) : (
          <div className="mc-card">
            <EmptyState
              title="No active pregnancy"
              text="The care team and obstetric history belong to an active pregnancy."
            />
          </div>
        ))}

      {tab === "visits" &&
        (current ? (
          <VisitsPanel
            pregnancyId={current.id}
            locationName={patient.location_name}
            hospitalZone={org.timezone || null}
            weeks={current.gestational_age_weeks}
            canRecord={isClinician}
          />
        ) : (
          <div className="mc-card">
            <EmptyState
              title="No active pregnancy"
              text="Antenatal visits belong to a pregnancy."
            />
          </div>
        ))}
      {tab === "reminders" &&
        (current ? (
          <RemindersPanel
            pregnancyId={current.id}
            hospitalZone={org.timezone || null}
            canRecord={isClinician}
          />
        ) : (
          <div className="mc-card">
            <EmptyState
              title="No active pregnancy"
              text="Clinical reminders belong to a pregnancy."
            />
          </div>
        ))}
      {tab === "postnatal" &&
        (episode ? (
          <PostnatalPanel
            pregnancyId={episode.id}
            episode={episode}
            locationName={patient.location_name}
            hospitalZone={org.timezone || null}
            canRecord={isClinician}
          />
        ) : (
          <div className="mc-card">
            <EmptyState
              title="No pregnancy on record"
              text="The birth and postnatal care belong to a pregnancy."
            />
          </div>
        ))}
      {tab === "mood" &&
        isClinician &&
        (episode ? (
          <MentalHealthPanel
            pregnancyId={episode.id}
            active={episode.status === "active"}
            locationName={patient.location_name}
            hospitalZone={org.timezone || null}
            canRecord={isClinician}
          />
        ) : (
          <div className="mc-card">
            <EmptyState
              title="No pregnancy on record"
              text="Mood screenings belong to a pregnancy."
            />
          </div>
        ))}
      {tab === "printouts" &&
        (episode ? (
          <PrintoutsPanel
            pregnancyId={episode.id}
            zone={org.timezone || null}
          />
        ) : (
          <div className="mc-card">
            <EmptyState
              title="No pregnancy on record"
              text="Printouts are made from a pregnancy."
            />
          </div>
        ))}
      {tab === "careplan" &&
        (current ? (
          <CarePlanPanel pregnancyId={current.id} />
        ) : (
          <div className="mc-card">
            <EmptyState
              title="No active pregnancy"
              text="A care plan is written for a pregnancy, from her readings."
            />
          </div>
        ))}

      {tab === "notes" && (
        <MonitoringNotesPanel
          patientId={patient.id}
          patientLocationName={patient.location_name}
        />
      )}

      {tab === "devices" &&
        (current ? (
          <PatientDevicesPanel
            pregnancyId={current.id}
            canWrite={canManageCareTeam}
          />
        ) : (
          <div className="mc-card">
            <EmptyState
              title="No active pregnancy"
              text="Device assignment needs an active pregnancy to attach to."
            />
          </div>
        ))}

      {tab === "documents" && (
        <PatientDocumentsPanel
          patientId={patient.id}
          pregnancyId={current?.id ?? null}
          patientName={patient.full_name}
        />
      )}

      {tab === "consents" && (
        <ConsentsAndContactsTab
          patientId={patient.id}
          zone={org.timezone || null}
        />
      )}
      {tab === "labs" && <PatientLabsPanel patientId={patient.id} canUpload />}
      {tab === "symptoms" && <SymptomReportsList patientId={patient.id} />}
      {tab === "medicines" &&
        (current ? (
          <AdherencePanel
            pregnancyId={current.id}
            canSchedule={user.role_code === "provider"}
          />
        ) : (
          <div className="mc-card">
            <EmptyState
              title="No active pregnancy"
              text="Medicine reminders belong to an active pregnancy."
            />
          </div>
        ))}
      {tab === "nutrition" &&
        (episode ? (
          <NutritionPanel
            pregnancyId={episode.id}
            zone={org.timezone || null}
          />
        ) : (
          <div className="mc-card">
            <EmptyState
              title="No pregnancy on record"
              text="The food log belongs to a pregnancy."
            />
          </div>
        ))}
      {tab === "companion" &&
        (episode ? (
          <CompanionPanel
            pregnancyId={episode.id}
            zone={org.timezone || null}
            canReview={isClinician}
          />
        ) : (
          <div className="mc-card">
            <EmptyState
              title="No pregnancy on record"
              text="Her birth plan and her logs belong to a pregnancy."
            />
          </div>
        ))}
      {tab === "instructions" &&
        (current ? (
          <InstructionsPanel pregnancyId={current.id} canWrite={isClinician} />
        ) : (
          <div className="mc-card">
            <EmptyState
              title="No active pregnancy"
              text="Instructions are written to a patient for an active pregnancy."
            />
          </div>
        ))}
      {tab === "appointments" && (
        <PatientAppointmentsPanel
          patientId={patient.id}
          patientName={patient.full_name}
          hospitalZone={org.timezone || null}
          myStaffId={user.staff_id ?? undefined}
          canBook={isClinician || isHospitalAdmin}
        />
      )}

      {tab === "history" && (
        <section className="mc-card">
          <div className="mc-card-head">
            <div>
              <div className="mc-card-title">Pregnancy history</div>
              <div className="mc-card-sub">
                Kept permanently — a previous complication is among the
                strongest predictors of the next pregnancy.
              </div>
            </div>
          </div>
          {pregnancies.length === 0 ? (
            <EmptyState title="Nothing recorded" />
          ) : (
            <div className="mc-rows">
              {pregnancies.map((p) => (
                <div key={p.id} className="mc-row">
                  <div className="mc-row-main">
                    <div className="mc-row-title">
                      {p.edd ? new Date(p.edd).getFullYear() : "Undated"} ·{" "}
                      {p.status_display}
                    </div>
                    <div className="mc-row-meta">
                      {[
                        p.edd && `EDD ${formatDate(p.edd)}`,
                        p.gravida !== null && `G${p.gravida}`,
                        p.para !== null && `P${p.para}`,
                        p.present_factors.length
                          ? `${p.present_factors.length} risk factor(s)`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                  {p.status === "active" && (
                    <span className="mc-ga">
                      {formatGestationalAge(p.gestational_age_display)}
                    </span>
                  )}
                  <span
                    className={`mc-badge mc-badge-${pregnancyTone(p.status)}`}
                  >
                    {p.status_display}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </>
  );
}

/**
 * The referring clinician outside this hospital, if any — a patient-level
 * fact (not tied to any one pregnancy), so it lives on Overview rather than
 * inside the pregnancy tab's Care Team card.
 */
function SecondaryProviderEditor({
  patient,
  canWrite,
}: {
  patient: PatientDetail;
  canWrite: boolean;
}) {
  const { data } = useSecondaryProviders();
  const providers = data?.results ?? [];
  const [value, setValue] = useState(patient.secondary_provider ?? "");
  const [saved, setSaved] = useState(false);
  const update = useUpdatePatient(patient.id);

  const dirty = value !== (patient.secondary_provider ?? "");

  const save = () => {
    setSaved(false);
    update.mutate(
      { secondary_provider: value || null },
      { onSuccess: () => setSaved(true) }
    );
  };

  return (
    <section className="mc-card" style={{ marginTop: 18 }}>
      <div className="mc-card-head">
        <div>
          <div className="mc-card-title">Secondary provider</div>
          <div className="mc-card-sub">
            An external clinician she also sees — a referring doctor or a
            specialist elsewhere.
          </div>
        </div>
      </div>
      <div className="mc-card-body">
        <label className="mc-label" htmlFor="secondary-provider">
          Secondary provider
        </label>
        <select
          id="secondary-provider"
          className="mc-input"
          value={value}
          disabled={!canWrite}
          onChange={(e) => setValue(e.target.value)}
        >
          <option value="">None</option>
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.affiliation && ` · ${p.affiliation}`}
            </option>
          ))}
        </select>

        {update.isError && (
          <p className="mc-alert mc-alert-error" style={{ marginTop: 12 }}>
            {update.error instanceof Error
              ? update.error.message
              : "Could not save this."}
          </p>
        )}
        {saved && !update.isPending && !dirty && (
          <p className="mc-alert mc-alert-success" style={{ marginTop: 12 }}>
            Saved.
          </p>
        )}

        {canWrite && (
          <button
            type="button"
            className="mc-btn mc-btn-sm"
            style={{ marginTop: 14 }}
            disabled={!dirty || update.isPending}
            onClick={save}
          >
            {update.isPending ? "Saving…" : "Save"}
          </button>
        )}
      </div>
    </section>
  );
}

/**
 * Provider/nurse/care_manager, editable directly on the pregnancy — there is
 * no separate care-team resource any more. Same role-filtered select pattern
 * as enrollment, so assigning someone here can't produce a value the server
 * would reject for a role mismatch.
 */
function CareTeamEditor({
  patientId,
  pregnancy,
  canWrite,
}: {
  patientId: string;
  pregnancy: Pregnancy;
  canWrite: boolean;
}) {
  const { data: clinicians = [] } = useClinicians();
  const providers = clinicians.filter((c) => c.role_code === "provider");
  const nurses = clinicians.filter((c) => c.role_code === "nurse");
  const careManagers = clinicians.filter((c) => c.role_code === "care_manager");

  const [provider, setProvider] = useState(pregnancy.provider ?? "");
  const [nurse, setNurse] = useState(pregnancy.nurse ?? "");
  const [careManager, setCareManager] = useState(pregnancy.care_manager ?? "");
  const [saved, setSaved] = useState(false);

  const update = useUpdatePregnancy(patientId, pregnancy.id);

  const dirty =
    provider !== (pregnancy.provider ?? "") ||
    nurse !== (pregnancy.nurse ?? "") ||
    careManager !== (pregnancy.care_manager ?? "");

  const save = () => {
    setSaved(false);
    update.mutate(
      {
        provider: provider || null,
        nurse: nurse || null,
        care_manager: careManager || null,
      },
      { onSuccess: () => setSaved(true) }
    );
  };

  return (
    <section className="mc-card" style={{ marginTop: 18 }}>
      <div className="mc-card-head">
        <div>
          <div className="mc-card-title">Care team</div>
          <div className="mc-card-sub">
            The provider is the accountable lead — what alert escalation routes
            to.
          </div>
        </div>
      </div>
      <div className="mc-card-body">
        <div className="mc-formgrid">
          <div>
            <label className="mc-label" htmlFor="ct-provider">
              Provider
            </label>
            <select
              id="ct-provider"
              className="mc-input"
              value={provider}
              disabled={!canWrite}
              onChange={(e) => setProvider(e.target.value)}
            >
              <option value="">Not assigned</option>
              {providers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mc-label" htmlFor="ct-nurse">
              Nurse
            </label>
            <select
              id="ct-nurse"
              className="mc-input"
              value={nurse}
              disabled={!canWrite}
              onChange={(e) => setNurse(e.target.value)}
            >
              <option value="">Not assigned</option>
              {nurses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mc-label" htmlFor="ct-care-manager">
              Care manager
            </label>
            <select
              id="ct-care-manager"
              className="mc-input"
              value={careManager}
              disabled={!canWrite}
              onChange={(e) => setCareManager(e.target.value)}
            >
              <option value="">Not assigned</option>
              {careManagers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {update.isError && (
          <p className="mc-alert mc-alert-error" style={{ marginTop: 12 }}>
            {update.error instanceof Error
              ? update.error.message
              : "Could not save the care team."}
          </p>
        )}
        {saved && !update.isPending && !dirty && (
          <p className="mc-alert mc-alert-success" style={{ marginTop: 12 }}>
            Saved.
          </p>
        )}

        {canWrite && (
          <button
            type="button"
            className="mc-btn mc-btn-sm"
            style={{ marginTop: 14 }}
            disabled={!dirty || update.isPending}
            onClick={save}
          >
            {update.isPending ? "Saving…" : "Save care team"}
          </button>
        )}
      </div>
    </section>
  );
}
