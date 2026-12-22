"use client";

import { useState } from "react";
import { CircleSlash, Undo2 } from "lucide-react";

import { todayInput } from "@/shared/lib/inputDates";
import { Loader } from "@/shared/ui/Loader";
import { SelectField } from "@/shared/ui/SelectField";
import {
  useBandAction,
  useLendableHospitals,
  useNgoBand,
} from "../hooks/useNgoBands";
import { SUBSIDY_LEVELS, type LendInput, type NgoBand } from "../types";
import { bandTrouble } from "./bandGroups";
import { BAND_STATUS } from "./bandStatus";
import { Dot, Facts, Meter } from "./blocks";
import { Drawer, DrawerPart } from "./Drawer";
import {
  ErrorNote,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  btnSmallDangerSolid,
  btnSmallPrimary,
  field,
  label,
} from "./ui";
import { dayTime } from "./when";

const EVENT_LABEL: Record<string, string> = {
  added: "Added to stock",
  allocated: "Allocated",
  loaned: "Lent to a hospital",
  recall_requested: "Recall requested",
  returned: "Returned",
  restocked: "Restocked",
  retired: "Retired",
};

type Step = "recall" | "retire" | "lend" | null;

/** Lend a band in stock to an approved hospital (tracking only; no money moves). */
function LendForm({
  busy,
  onSubmit,
  onCancel,
}: {
  busy: boolean;
  onSubmit: (l: LendInput) => void;
  onCancel: () => void;
}) {
  const [search, setSearch] = useState("");
  const hospitals = useLendableHospitals(search, true);
  const [form, setForm] = useState<LendInput>({
    organization: "",
    subsidy_level: "standard",
    due_back_on: "",
    note: "",
  });
  return (
    <form
      className="ngo-box ngo-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(form);
      }}
    >
      <label className={label}>
        Find a hospital
        <input
          maxLength={100}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Name or city"
          className={field}
        />
      </label>
      <label className={label}>
        Hospital
        <SelectField
          required
          value={form.organization}
          onChange={(e) => setForm({ ...form, organization: e.target.value })}
          className={field}
        >
          <option value="">Choose a hospital</option>
          {hospitals.data?.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
              {h.city ? ` (${h.city})` : ""}
            </option>
          ))}
        </SelectField>
      </label>
      <label className={label}>
        Cost to the hospital
        <SelectField
          value={form.subsidy_level}
          onChange={(e) =>
            setForm({
              ...form,
              subsidy_level: e.target.value as LendInput["subsidy_level"],
            })
          }
          className={field}
        >
          {SUBSIDY_LEVELS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </SelectField>
      </label>
      <label className={label}>
        Due back on (optional)
        <input
          type="date"
          value={form.due_back_on}
          min={todayInput()}
          onChange={(e) => setForm({ ...form, due_back_on: e.target.value })}
          className={field}
        />
      </label>
      <label className={`${label} ngo-wide`}>
        Note (optional)
        <input
          maxLength={500}
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
          className={field}
        />
      </label>
      <p className="ngo-hint ngo-wide">
        This records the loan only. No money moves through MomCare.
      </p>
      <div className="ngo-actions ngo-wide">
        <button
          type="submit"
          disabled={busy || !form.organization}
          className={btnPrimary}
        >
          Lend band
        </button>
        <button type="button" onClick={onCancel} className={btnGhost}>
          Cancel
        </button>
      </div>
    </form>
  );
}

/** Right-hand detail panel: band facts, lifecycle actions, and its history. */
export function BandDrawer({
  band,
  onClose,
}: {
  band: NgoBand;
  onClose: () => void;
}) {
  const act = useBandAction();
  // The list row has no event log; the detail call does.
  const detail = useNgoBand(band.id);
  const events = detail.data?.events ?? [];
  const [step, setStep] = useState<Step>(null);
  const [reason, setReason] = useState("");

  const inField =
    band.status === "deployed" ||
    band.status === "offline" ||
    band.status === "low_battery" ||
    band.status === "recall_pending";
  const canRecall = inField && band.status !== "recall_pending";
  const canRetire = band.status === "in_stock" || band.status === "returned";

  const run = (a: Parameters<typeof act.mutate>[0]) =>
    act.mutate(a, {
      onSuccess: () => {
        setStep(null);
        setReason("");
      },
    });

  const status = BAND_STATUS[band.status];
  const low = band.batteryPercent !== null && band.batteryPercent < 20;

  return (
    <Drawer
      label={`Band ${band.serial}`}
      title={band.serial}
      lead={<Dot icon={status.Icon} tone={status.dot} />}
      badges={
        <>
          <Pill tone={status.pill}>{status.label}</Pill>
          {bandTrouble(band)}
        </>
      }
      onClose={onClose}
    >
      <div className="ngo-box">
        <div className="ngo-part-head">
          <h3 className="ngo-h3">Battery</h3>
          <b className="ngo-item-num">
            {band.batteryPercent === null
              ? "No level yet"
              : `${band.batteryPercent}%`}
          </b>
        </div>
        <Meter
          value={band.batteryPercent ?? 0}
          tone={low ? "medium" : "main"}
          label={
            band.batteryPercent === null
              ? "No battery level sent yet"
              : `Battery ${band.batteryPercent} percent`
          }
        />
      </div>

      <Facts
        items={[
          { label: "Held by", value: band.holderName ?? "—" },
          { label: "Hospital", value: band.hospitalName ?? "—" },
          { label: "Batch", value: band.batch },
          {
            label: "Last sync",
            value: band.lastSyncAt ? dayTime(band.lastSyncAt) : "Never",
          },
        ]}
      />

      <DrawerPart title="Actions">
        {act.error && (
          <div className="ngo-gap">
            <ErrorNote error={act.error} />
          </div>
        )}
        {step === "lend" ? (
          <LendForm
            busy={act.isPending}
            onSubmit={(lend) => run({ kind: "lend", id: band.id, lend })}
            onCancel={() => setStep(null)}
          />
        ) : step ? (
          <div className="ngo-box ngo-form">
            <label className={`${label} ngo-wide`}>
              {step === "recall"
                ? "Why is this band being recalled?"
                : "Why is this band being retired? This cannot be undone."}
              <input
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                autoFocus
                className={field}
              />
            </label>
            <div className="ngo-actions ngo-wide">
              <button
                type="button"
                disabled={
                  act.isPending || (step === "retire" && !reason.trim())
                }
                onClick={() => run({ kind: step, id: band.id, reason })}
                className={
                  step === "retire" ? btnSmallDangerSolid : btnSmallPrimary
                }
              >
                {step === "recall" ? "Confirm recall" : "Retire band"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep(null);
                  setReason("");
                }}
                className={btnSmall}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="ngo-actions">
            {inField && (
              <button
                type="button"
                disabled={act.isPending}
                onClick={() => run({ kind: "returned", id: band.id })}
                className={btnPrimary}
              >
                Mark returned
              </button>
            )}
            {canRecall && (
              <button
                type="button"
                onClick={() => setStep("recall")}
                className={btnGhost}
              >
                <Undo2 size={16} strokeWidth={1.9} aria-hidden />
                Request recall
              </button>
            )}
            {band.status === "returned" && (
              <button
                type="button"
                disabled={act.isPending}
                onClick={() => run({ kind: "restock", id: band.id })}
                className={btnPrimary}
              >
                Restock
              </button>
            )}
            {band.status === "in_stock" && (
              <button
                type="button"
                onClick={() => setStep("lend")}
                className={btnPrimary}
              >
                Lend to a hospital
              </button>
            )}
            {canRetire && (
              <button
                type="button"
                onClick={() => setStep("retire")}
                className="mc-btn-ghost mc-btn-danger"
              >
                <CircleSlash size={16} strokeWidth={1.9} aria-hidden />
                Retire
              </button>
            )}
            {band.status === "retired" && (
              <p className="ngo-hint">
                This band is retired and cannot be changed.
              </p>
            )}
          </div>
        )}
      </DrawerPart>

      <DrawerPart title="History">
        {detail.isLoading && (
          <Loader kind="band" size="sm" label="Loading history" />
        )}
        {detail.isError && (
          <ErrorNote error={new Error("The history could not be loaded.")} />
        )}
        {detail.isSuccess && events.length === 0 && (
          <p className="ngo-hint">No history yet.</p>
        )}
        <ol className="ngo-trail">
          {[...events].reverse().map((e) => (
            <li key={e.id}>
              <span className="ngo-item-title">
                {EVENT_LABEL[e.type] ?? e.typeLabel ?? e.type}
              </span>
              {e.note && <span className="ngo-trail-note">{e.note}</span>}
              <span className="ngo-item-sub">{dayTime(e.at)}</span>
            </li>
          ))}
        </ol>
      </DrawerPart>
    </Drawer>
  );
}
