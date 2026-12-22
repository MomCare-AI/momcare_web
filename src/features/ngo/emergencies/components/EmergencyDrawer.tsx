"use client";

import { useState } from "react";
import { Ambulance, Hospital, MapPin, Phone, Siren } from "lucide-react";

import { NgoApiError } from "../../api";
import { Dot, Facts } from "../../components/blocks";
import { Bubble, Composer } from "../../components/Chat";
import { Drawer, DrawerPart } from "../../components/Drawer";
import { dayTime } from "../../components/when";
import { CaseProgress } from "../caseSteps";
import { Loader } from "@/shared/ui/Loader";
import { useAmbulances } from "../../fleet/hooks";
import {
  ErrorNote,
  Pill,
  btnGhost,
  btnPrimary,
  field,
} from "../../components/ui";
import {
  useAddCaseNote,
  useCase,
  useCaseAction,
  useCaseNotes,
  useHospitals,
  useTrack,
} from "../hooks";
import type { CaseStatus, NgoCase } from "../types";
import { SelectField } from "@/shared/ui/SelectField";

const SEVERITY_TONE = { critical: "red", urgent: "amber" } as const;

function minutesText(m: number | null) {
  if (m === null) return null;
  return m <= 0 ? "due now" : `about ${m} min`;
}

const ETA_STATUS: Record<string, string> = {
  no_position: "No position from the ambulance yet.",
  pickup_not_located: "Her location is not available to work out the time.",
  destination_not_located: "The hospital's location is not recorded.",
};

/** The case's detail: what the NGO may see, the next step, and the record so far. */
export function EmergencyDrawer({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const { data: c, isLoading, error } = useCase(id);
  const gone = error instanceof NgoApiError && error.status === 404;

  return (
    <Drawer
      label="Emergency case"
      title={c?.area.label ?? "Emergency request"}
      lead={
        <Dot icon={Siren} tone={c?.severity === "urgent" ? "medium" : "high"} />
      }
      badges={
        c && (
          <>
            <Pill tone={SEVERITY_TONE[c.severity]}>{c.severity_label}</Pill>
            <Pill tone="teal">{c.status_label}</Pill>
          </>
        )
      }
      onClose={onClose}
    >
      {isLoading && <Loader kind="pulse" label="Loading the case" />}
      <ErrorNote error={error} />
      {/* A 404 means the case is no longer this NGO's to see (declined, or
          another NGO accepted it): the cached copy and its Accept button
          must not stay on screen (review batch 43). */}
      {c && !gone && <CaseBody c={c} onClose={onClose} />}
    </Drawer>
  );
}

function CaseBody({ c, onClose }: { c: NgoCase; onClose: () => void }) {
  const act = useCaseAction();
  const finished = c.status === "closed" || c.status === "cancelled";

  return (
    <>
      <CaseProgress status={c.status} />
      <DrawerPart title="Where">
        <Facts
          items={[
            { label: "Area", value: c.area.label ?? "Not given" },
            {
              label: "Hospital",
              value: c.destination_hospital?.name ?? "Not chosen yet",
            },
          ]}
        />
        {c.is_owner && !finished && <LocationBlock c={c} />}
        {!c.is_owner && (
          <p className="ngo-text ngo-gaptop">
            Her exact location and phone number are shared only with the NGO
            that accepts this request.
          </p>
        )}
      </DrawerPart>

      <ErrorNote error={act.error} />

      <Steps c={c} act={act} onClose={onClose} />

      {c.is_owner && c.ambulance && (
        <DrawerPart title="Ambulance">
          <p className="ngo-who">
            <Dot icon={Ambulance} tone="main" size={19} />
            <span className="ngo-item-main">
              <span className="ngo-who-name">
                {c.ambulance.registration_number}
              </span>
              <span className="ngo-item-sub">
                {c.ambulance.vehicle_type_label}
              </span>
            </span>
          </p>
        </DrawerPart>
      )}

      {c.is_owner && <TrackBlock c={c} />}

      {c.is_owner && c.destination_hospital && (
        <Notes id={c.id} finished={finished} />
      )}

      {c.is_owner && c.events && (
        <DrawerPart title="History">
          <ol className="ngo-trail">
            {[...c.events].reverse().map((e) => (
              <li key={e.id}>
                <span className="ngo-item-title">{e.type_label}</span>
                {e.note && <span className="ngo-trail-note">{e.note}</span>}
                <span className="ngo-item-sub">{dayTime(e.at)}</span>
              </li>
            ))}
          </ol>
        </DrawerPart>
      )}

      {c.status === "cancelled" && (
        <DrawerPart title="Cancelled">
          <p className="ngo-text">{c.cancel_reason || "No reason given."}</p>
        </DrawerPart>
      )}
      {c.status === "closed" && c.outcome_note && (
        <DrawerPart title="Outcome">
          <p className="ngo-text">{c.outcome_note}</p>
        </DrawerPart>
      )}
    </>
  );
}

function LocationBlock({ c }: { c: NgoCase }) {
  if (!c.access.active) {
    return <p className="ngo-text">Access to her location has ended.</p>;
  }
  const loc = c.location;
  return (
    <div className="ngo-box ngo-place">
      <h4 className="ngo-h3">
        <MapPin size={17} strokeWidth={1.9} aria-hidden />
        Her location (shared for this case only)
      </h4>
      {loc?.address && <p>{loc.address}</p>}
      {loc?.latitude != null && loc.longitude != null ? (
        <p>
          {loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)}
          {loc.accuracy_m != null && (
            <span className="ngo-hint"> (±{loc.accuracy_m} m)</span>
          )}
        </p>
      ) : (
        !loc?.address && <p>No location was sent.</p>
      )}
      {c.callback_phone && (
        <p className="ngo-call">
          <Phone size={17} strokeWidth={1.9} aria-hidden />
          Call her: <a href={`tel:${c.callback_phone}`}>{c.callback_phone}</a>
        </p>
      )}
      {c.access.expires_at && (
        <p className="ngo-hint">
          Access ends {dayTime(c.access.expires_at)} or when the case closes.
        </p>
      )}
    </div>
  );
}

type Act = ReturnType<typeof useCaseAction>;

/** Only the next legal steps are offered; the server still decides. */
function Steps({
  c,
  act,
  onClose,
}: {
  c: NgoCase;
  act: Act;
  onClose: () => void;
}) {
  const [form, setForm] = useState<
    null | "decline" | "dispatch" | "cancel" | "close" | "destination" | "eta"
  >(null);
  const [text, setText] = useState("");
  const [ambulance, setAmbulance] = useState("");
  const [eta, setEta] = useState("");
  const [search, setSearch] = useState("");
  const ambulances = useAmbulances();
  const hospitals = useHospitals(search, form === "destination");

  const reset = () => {
    setForm(null);
    setText("");
    setAmbulance("");
    setEta("");
    setSearch("");
  };
  const run = (
    action: Parameters<Act["mutate"]>[0]["action"],
    body?: Parameters<Act["mutate"]>[0]["body"]
  ) =>
    act.mutate(
      { id: c.id, action, body },
      // A declined request leaves this NGO's view: close, do not show it on.
      { onSuccess: action === "decline" ? onClose : reset }
    );

  const status: CaseStatus = c.status;
  const open = !["closed", "cancelled"].includes(status);
  if (!open) return null;

  const etaBody = eta.trim() ? { eta_minutes: Number(eta) } : {};

  return (
    <DrawerPart title="Next step">
      {form === null && (
        <div className="ngo-actions">
          {!c.is_owner && status === "requested" && (
            <>
              <button
                type="button"
                className={btnPrimary}
                disabled={act.isPending}
                onClick={() => run("accept")}
              >
                Accept this request
              </button>
              <button
                type="button"
                className={btnGhost}
                onClick={() => setForm("decline")}
              >
                Decline
              </button>
            </>
          )}
          {c.is_owner && status === "accepted" && (
            <button
              type="button"
              className={btnPrimary}
              onClick={() => setForm("dispatch")}
            >
              Dispatch an ambulance
            </button>
          )}
          {c.is_owner && status === "dispatched" && (
            <button
              type="button"
              className={btnPrimary}
              disabled={act.isPending}
              onClick={() => run("en-route")}
            >
              Mark en route
            </button>
          )}
          {c.is_owner && status === "en_route" && (
            <button
              type="button"
              className={btnPrimary}
              disabled={act.isPending}
              onClick={() => run("arrive")}
            >
              Mark arrived
            </button>
          )}
          {c.is_owner && status === "arrived" && (
            <>
              <button
                type="button"
                className={btnPrimary}
                disabled={act.isPending}
                onClick={() => run("hand-over")}
              >
                Handed over at hospital
              </button>
              <button
                type="button"
                className={btnGhost}
                onClick={() => setForm("close")}
              >
                Close without handover
              </button>
            </>
          )}
          {c.is_owner && status === "handed_to_hospital" && (
            <button
              type="button"
              className={btnPrimary}
              onClick={() => setForm("close")}
            >
              Close the case
            </button>
          )}
          {c.is_owner &&
            ["accepted", "dispatched", "en_route"].includes(status) && (
              <button
                type="button"
                className={btnGhost}
                onClick={() => setForm("eta")}
              >
                Update arrival time
              </button>
            )}
          {c.is_owner && status !== "handed_to_hospital" && (
            <button
              type="button"
              className={btnGhost}
              onClick={() => setForm("destination")}
            >
              {c.destination_hospital ? "Change hospital" : "Choose hospital"}
            </button>
          )}
          {c.is_owner && (
            <button
              type="button"
              className={btnGhost}
              onClick={() => setForm("cancel")}
            >
              Cancel the case
            </button>
          )}
        </div>
      )}

      {(form === "decline" || form === "cancel" || form === "close") && (
        <form
          className="ngo-box ngo-stackgap"
          onSubmit={(e) => {
            e.preventDefault();
            if (form === "close") run("close", { note: text.trim() });
            else run(form, { reason: text.trim() });
          }}
        >
          <label className="ngo-field">
            {form === "decline" && "Why are you declining? (optional)"}
            {form === "cancel" && "Why is the case being cancelled? (required)"}
            {form === "close" &&
              (c.status === "arrived"
                ? "What happened? (required before a handover, e.g. treated at the scene)"
                : "Closing note (optional)")}
            <input
              maxLength={500}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className={field}
            />
          </label>
          <div className="ngo-actions">
            <button
              type="submit"
              className={btnPrimary}
              disabled={
                act.isPending ||
                (form === "cancel" && !text.trim()) ||
                (form === "close" && c.status === "arrived" && !text.trim())
              }
            >
              Confirm
            </button>
            <button type="button" className={btnGhost} onClick={reset}>
              Back
            </button>
          </div>
        </form>
      )}

      {form === "dispatch" && (
        <form
          className="ngo-box ngo-stackgap"
          onSubmit={(e) => {
            e.preventDefault();
            run("dispatch", { ambulance, ...etaBody });
          }}
        >
          <label className="ngo-field">
            Ambulance
            <SelectField
              value={ambulance}
              onChange={(e) => setAmbulance(e.target.value)}
              className={field}
            >
              <option value="">Choose an ambulance</option>
              {ambulances.data
                ?.filter((a) => a.status === "available")
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.registration_number} ({a.vehicle_type_label})
                  </option>
                ))}
            </SelectField>
          </label>
          {ambulances.data &&
            !ambulances.data.some((a) => a.status === "available") && (
              <p className="ngo-hint" role="status">
                No ambulance is available right now.
              </p>
            )}
          <label className="ngo-field">
            Expected arrival in minutes (optional)
            <input
              type="number"
              min={0}
              value={eta}
              onChange={(e) => setEta(e.target.value)}
              className={field}
            />
          </label>
          <div className="ngo-actions">
            <button
              type="submit"
              className={btnPrimary}
              disabled={!ambulance || act.isPending}
            >
              Dispatch
            </button>
            <button type="button" className={btnGhost} onClick={reset}>
              Back
            </button>
          </div>
        </form>
      )}

      {form === "eta" && (
        <form
          className="ngo-box ngo-stackgap"
          onSubmit={(e) => {
            e.preventDefault();
            run("eta", { eta_minutes: Number(eta) });
          }}
        >
          <label className="ngo-field">
            Minutes until arrival
            <input
              type="number"
              min={0}
              required
              value={eta}
              onChange={(e) => setEta(e.target.value)}
              className={field}
            />
          </label>
          <div className="ngo-actions">
            <button
              type="submit"
              className={btnPrimary}
              disabled={!eta.trim() || act.isPending}
            >
              Update
            </button>
            <button type="button" className={btnGhost} onClick={reset}>
              Back
            </button>
          </div>
        </form>
      )}

      {form === "destination" && (
        <div className="ngo-box ngo-stackgap">
          <label className="ngo-field">
            Search hospitals
            <input
              maxLength={100}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={field}
            />
          </label>
          <ul className="ngo-list ngo-scroll ngo-flush">
            {hospitals.data?.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  className="ngo-item"
                  disabled={act.isPending}
                  onClick={() => run("destination", { organization: h.id })}
                >
                  <Hospital size={18} strokeWidth={1.9} aria-hidden />
                  <span className="ngo-item-main">
                    <span className="ngo-item-title">{h.name}</span>
                    <span className="ngo-item-sub">{h.city}</span>
                  </span>
                </button>
              </li>
            ))}
            {hospitals.data?.length === 0 && (
              <li className="ngo-hint">No hospital found.</li>
            )}
          </ul>
          <button type="button" className={btnGhost} onClick={reset}>
            Back
          </button>
        </div>
      )}
    </DrawerPart>
  );
}

function TrackBlock({ c }: { c: NgoCase }) {
  const committed = ["dispatched", "en_route", "arrived"].includes(c.status);
  const track = useTrack(c.id, committed && c.access.active);
  if (!committed) return null;
  // Once access ends the server sends no ETA; the last cached track must not
  // keep showing one under "Position access has ended" (review batch 43).
  const eta = c.access.active ? (track.data?.eta ?? c.eta) : null;
  return (
    <DrawerPart title="Ambulance position and arrival">
      {!c.access.active && (
        <p className="ngo-text">Position access has ended.</p>
      )}
      {eta && (
        <div className="ngo-box ngo-place">
          {eta.status === "ok" ? (
            <p>
              {eta.leg === "to_her"
                ? "To her"
                : `To ${eta.destination?.name ?? "the hospital"}`}
              : {minutesText(eta.minutes)}
              {eta.distance_km != null && ` · ${eta.distance_km} km`}
              {eta.estimate && (
                <span className="ngo-hint">
                  {" "}
                  (a rough estimate, not a route)
                </span>
              )}
            </p>
          ) : (
            <p>{ETA_STATUS[eta.status] ?? "No estimate yet."}</p>
          )}
          {eta.last_fix_age_seconds != null && (
            <p className="ngo-hint">
              Last position {Math.round(eta.last_fix_age_seconds / 60)} min ago
              {eta.stale ? ", so it may be out of date" : ""}
            </p>
          )}
        </div>
      )}
      {c.access.active && track.data && (
        <p className="ngo-hint">
          {track.data.positions.length} position
          {track.data.positions.length === 1 ? "" : "s"} recorded.
        </p>
      )}
    </DrawerPart>
  );
}

function Notes({ id, finished }: { id: string; finished: boolean }) {
  const notes = useCaseNotes(id, true);
  const add = useAddCaseNote(id);
  const [body, setBody] = useState("");
  return (
    <DrawerPart title="Messages with the hospital">
      {notes.isLoading && (
        <Loader kind="chat" size="sm" label="Loading messages" />
      )}
      <ErrorNote error={notes.error} />
      <ul className="ngo-thread">
        {notes.data?.length === 0 && (
          <li className="ngo-hint">No messages yet.</li>
        )}
        {notes.data?.map((n) => (
          <Bubble
            key={n.id}
            mine={n.side === "ngo"}
            author={n.author_name}
            at={n.created_at}
          >
            {n.body}
          </Bubble>
        ))}
      </ul>
      <ErrorNote error={add.error} />
      {!finished && (
        <Composer
          label="Message to the hospital"
          placeholder="Write to the hospital"
          value={body}
          onChange={setBody}
          maxLength={2000}
          busy={add.isPending}
          onSend={() => add.mutate(body, { onSuccess: () => setBody("") })}
        />
      )}
    </DrawerPart>
  );
}
