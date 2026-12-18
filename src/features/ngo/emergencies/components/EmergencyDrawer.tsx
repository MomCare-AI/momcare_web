"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { NgoApiError } from "../../api";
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

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t border-slate-200 p-5">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </h3>
      <div className="mt-3">{children}</div>
    </div>
  );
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="mc-ngo-backdrop absolute inset-0"
        onClick={onClose}
        aria-hidden
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Emergency case"
        className="relative flex h-full w-full max-w-lg flex-col overflow-y-auto bg-white mc-ngo-drawer-panel"
      >
        <div className="flex items-start justify-between p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Emergency request
            </h2>
            {c && (
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Pill tone={SEVERITY_TONE[c.severity]}>{c.severity_label}</Pill>
                <Pill tone="teal">{c.status_label}</Pill>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 active:bg-slate-200"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        {isLoading && (
          <p className="px-5 pb-5 text-sm text-slate-500">Loading…</p>
        )}
        <div className="px-5">
          <ErrorNote error={error} />
        </div>
        {/* A 404 means the case is no longer this NGO's to see (declined, or
            another NGO accepted it): the cached copy and its Accept button
            must not stay on screen (review batch 43). */}
        {c && !gone && <CaseBody c={c} onClose={onClose} />}
      </aside>
    </div>
  );
}

function CaseBody({ c, onClose }: { c: NgoCase; onClose: () => void }) {
  const act = useCaseAction();
  const finished = c.status === "closed" || c.status === "cancelled";

  return (
    <>
      <Section title="Where">
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Area</dt>
            <dd className="text-slate-900">{c.area.label ?? "Not given"}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Hospital</dt>
            <dd className="text-slate-900">
              {c.destination_hospital?.name ?? "Not chosen yet"}
            </dd>
          </div>
        </dl>
        {c.is_owner && !finished && <LocationBlock c={c} />}
        {!c.is_owner && (
          <p className="mt-3 text-sm text-slate-500">
            Her exact location and phone number are shared only with the NGO
            that accepts this request.
          </p>
        )}
      </Section>

      <ErrorNote error={act.error} />

      <Steps c={c} act={act} onClose={onClose} />

      {c.is_owner && c.ambulance && (
        <Section title="Ambulance">
          <p className="text-sm text-slate-900">
            {c.ambulance.registration_number}{" "}
            <span className="text-slate-500">
              ({c.ambulance.vehicle_type_label})
            </span>
          </p>
        </Section>
      )}

      {c.is_owner && <TrackBlock c={c} />}

      {c.is_owner && c.destination_hospital && (
        <Notes id={c.id} finished={finished} />
      )}

      {c.is_owner && c.events && (
        <Section title="History">
          <ol className="space-y-3">
            {[...c.events].reverse().map((e) => (
              <li key={e.id} className="text-sm">
                <p className="font-medium text-slate-900">{e.type_label}</p>
                {e.note && <p className="text-slate-600">{e.note}</p>}
                <p className="text-xs text-slate-400">
                  {new Date(e.at).toLocaleString()}
                </p>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {c.status === "cancelled" && (
        <Section title="Cancelled">
          <p className="text-sm text-slate-700">
            {c.cancel_reason || "No reason given."}
          </p>
        </Section>
      )}
      {c.status === "closed" && c.outcome_note && (
        <Section title="Outcome">
          <p className="text-sm text-slate-700">{c.outcome_note}</p>
        </Section>
      )}
    </>
  );
}

function LocationBlock({ c }: { c: NgoCase }) {
  if (!c.access.active) {
    return (
      <p className="mt-3 text-sm text-slate-500">
        Access to her location has ended.
      </p>
    );
  }
  const loc = c.location;
  return (
    <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        Her location (shared for this case only)
      </p>
      {loc?.address && <p className="mt-2 text-slate-900">{loc.address}</p>}
      {loc?.latitude != null && loc.longitude != null ? (
        <p className="mt-1 text-slate-700">
          {loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)}
          {loc.accuracy_m != null && (
            <span className="text-slate-500"> (±{loc.accuracy_m} m)</span>
          )}
        </p>
      ) : (
        !loc?.address && (
          <p className="mt-2 text-slate-600">No location was sent.</p>
        )
      )}
      {c.callback_phone && (
        <p className="mt-2">
          Call her:{" "}
          <a
            href={`tel:${c.callback_phone}`}
            className="font-medium text-teal-700 underline"
          >
            {c.callback_phone}
          </a>
        </p>
      )}
      {c.access.expires_at && (
        <p className="mt-2 text-xs text-slate-500">
          Access ends {new Date(c.access.expires_at).toLocaleString()} or when
          the case closes.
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
    <Section title="Next step">
      {form === null && (
        <div className="flex flex-wrap gap-2">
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
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (form === "close") run("close", { note: text.trim() });
            else run(form, { reason: text.trim() });
          }}
        >
          <label className="block text-sm font-medium text-slate-700">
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
              className={`${field} mt-1`}
            />
          </label>
          <div className="flex gap-2">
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
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            run("dispatch", { ambulance, ...etaBody });
          }}
        >
          <label className="block text-sm font-medium text-slate-700">
            Ambulance
            <SelectField
              value={ambulance}
              onChange={(e) => setAmbulance(e.target.value)}
              className={`${field} mt-1`}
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
              <p className="text-sm text-amber-800">
                No ambulance is available right now.
              </p>
            )}
          <label className="block text-sm font-medium text-slate-700">
            Expected arrival in minutes (optional)
            <input
              type="number"
              min={0}
              value={eta}
              onChange={(e) => setEta(e.target.value)}
              className={`${field} mt-1`}
            />
          </label>
          <div className="flex gap-2">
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
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            run("eta", { eta_minutes: Number(eta) });
          }}
        >
          <label className="block text-sm font-medium text-slate-700">
            Minutes until arrival
            <input
              type="number"
              min={0}
              required
              value={eta}
              onChange={(e) => setEta(e.target.value)}
              className={`${field} mt-1`}
            />
          </label>
          <div className="flex gap-2">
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
        <div className="space-y-3">
          <label className="block text-sm font-medium text-slate-700">
            Search hospitals
            <input
              maxLength={100}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${field} mt-1`}
            />
          </label>
          <ul className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
            {hospitals.data?.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50"
                  disabled={act.isPending}
                  onClick={() => run("destination", { organization: h.id })}
                >
                  {h.name} <span className="text-slate-500">· {h.city}</span>
                </button>
              </li>
            ))}
            {hospitals.data?.length === 0 && (
              <li className="px-3 py-2 text-sm text-slate-500">
                No hospital found.
              </li>
            )}
          </ul>
          <button type="button" className={btnGhost} onClick={reset}>
            Back
          </button>
        </div>
      )}
    </Section>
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
    <Section title="Ambulance position and arrival">
      {!c.access.active && (
        <p className="text-sm text-slate-500">Position access has ended.</p>
      )}
      {eta && (
        <div className="text-sm text-slate-800">
          {eta.status === "ok" ? (
            <p>
              {eta.leg === "to_her"
                ? "To her"
                : `To ${eta.destination?.name ?? "the hospital"}`}
              : {minutesText(eta.minutes)}
              {eta.distance_km != null && ` · ${eta.distance_km} km`}
              {eta.estimate && (
                <span className="text-slate-500">
                  {" "}
                  (a rough estimate, not a route)
                </span>
              )}
            </p>
          ) : (
            <p className="text-slate-600">
              {ETA_STATUS[eta.status] ?? "No estimate yet."}
            </p>
          )}
          {eta.last_fix_age_seconds != null && (
            <p className="mt-1 text-xs text-slate-500">
              Last position {Math.round(eta.last_fix_age_seconds / 60)} min ago
              {eta.stale ? " — it may be out of date" : ""}
            </p>
          )}
        </div>
      )}
      {c.access.active && track.data && (
        <p className="mt-2 text-xs text-slate-500">
          {track.data.positions.length} position
          {track.data.positions.length === 1 ? "" : "s"} recorded.
        </p>
      )}
    </Section>
  );
}

function Notes({ id, finished }: { id: string; finished: boolean }) {
  const notes = useCaseNotes(id, true);
  const add = useAddCaseNote(id);
  const [body, setBody] = useState("");
  return (
    <Section title="Messages with the hospital">
      <ul className="space-y-2">
        {notes.data?.length === 0 && (
          <li className="text-sm text-slate-500">No messages yet.</li>
        )}
        {notes.data?.map((n) => (
          <li
            key={n.id}
            className={`rounded-xl px-3 py-2 text-sm ${
              n.side === "ngo"
                ? "bg-teal-50 text-teal-900"
                : "bg-slate-100 text-slate-800"
            }`}
          >
            <p>{n.body}</p>
            <p className="mt-1 text-xs text-slate-500">
              {n.author_name} · {new Date(n.created_at).toLocaleString()}
            </p>
          </li>
        ))}
      </ul>
      <ErrorNote error={add.error} />
      {!finished && (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            add.mutate(body, { onSuccess: () => setBody("") });
          }}
        >
          <input
            aria-label="Message to the hospital"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={2000}
            className={field}
          />
          <button
            type="submit"
            className={btnPrimary}
            disabled={!body.trim() || add.isPending}
          >
            Send
          </button>
        </form>
      )}
    </Section>
  );
}
