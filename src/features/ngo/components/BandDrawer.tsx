"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

import {
  useBandAction,
  useLendableHospitals,
  useNgoBand,
} from "../hooks/useNgoBands";
import { SUBSIDY_LEVELS, type LendInput, type NgoBand } from "../types";
import { BAND_STATUS } from "./bandStatus";
import { todayInput } from "@/shared/lib/inputDates";
import { SelectField } from "@/shared/ui/SelectField";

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
  const input =
    "mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-600";
  const label = "block text-sm font-medium text-slate-700";
  return (
    <form
      className="space-y-3 rounded-xl bg-slate-50 p-4"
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
          className={input}
        />
      </label>
      <label className={label}>
        Hospital
        <SelectField
          required
          value={form.organization}
          onChange={(e) => setForm({ ...form, organization: e.target.value })}
          className={input}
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
          className={input}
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
          className={input}
        />
      </label>
      <label className={label}>
        Note (optional)
        <input
          maxLength={500}
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
          className={input}
        />
      </label>
      <p className="text-xs text-slate-500">
        This records the loan only. No money moves through MomCare.
      </p>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy || !form.organization}
          className="rounded-lg bg-teal-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-700 disabled:opacity-50"
        >
          Lend band
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-white"
        >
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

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

  const btn =
    "rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-50 transition-colors";
  const status = BAND_STATUS[band.status];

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
        aria-label={`Band ${band.serial}`}
        className="relative flex h-full w-full max-w-md flex-col overflow-y-auto bg-white mc-ngo-drawer-panel"
      >
        <div className="flex items-start justify-between border-b border-slate-200 p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{band.serial}</h2>
            <span
              className={`mt-1 inline-block whitespace-nowrap rounded-full border px-2.5 py-[3px] text-xs font-semibold leading-[1.35] ${status.cls}`}
            >
              {status.label}
            </span>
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

        <dl className="grid grid-cols-2 gap-4 p-5 text-sm">
          {[
            ["Batch", band.batch],
            [
              "Battery",
              band.batteryPercent === null ? "—" : `${band.batteryPercent}%`,
            ],
            ["Held by", band.holderName ?? "—"],
            ["Hospital", band.hospitalName ?? "—"],
            [
              "Last sync",
              band.lastSyncAt
                ? new Date(band.lastSyncAt).toLocaleString()
                : "Never",
            ],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {k}
              </dt>
              <dd className="mt-1 text-slate-900">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="space-y-3 border-t border-slate-200 p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Actions
          </h3>

          {act.error && (
            <p
              role="alert"
              className="rounded-xl border border-[var(--c-high-border)] bg-[var(--c-high-soft)] px-4 py-3 text-sm text-[var(--c-high-text)]"
            >
              {act.error.message}
            </p>
          )}

          {step === "lend" ? (
            <LendForm
              busy={act.isPending}
              onSubmit={(lend) => run({ kind: "lend", id: band.id, lend })}
              onCancel={() => setStep(null)}
            />
          ) : step ? (
            <div className="space-y-3 rounded-xl bg-slate-50 p-4">
              <label
                htmlFor="reason"
                className="block text-sm font-medium text-slate-700"
              >
                {step === "recall"
                  ? "Why is this band being recalled?"
                  : "Why is this band being retired? This cannot be undone."}
              </label>
              <input
                maxLength={500}
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                autoFocus
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-teal-600"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={
                    act.isPending || (step === "retire" && !reason.trim())
                  }
                  onClick={() => run({ kind: step, id: band.id, reason })}
                  className={`${btn} ${
                    step === "retire"
                      ? "bg-red-600 text-white hover:bg-red-700"
                      : "bg-teal-600 text-white hover:bg-teal-700"
                  }`}
                >
                  {step === "recall" ? "Confirm recall" : "Retire band"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep(null);
                    setReason("");
                  }}
                  className={`${btn} border border-slate-200 text-slate-700 hover:bg-white`}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {canRecall && (
                <button
                  type="button"
                  onClick={() => setStep("recall")}
                  className={`${btn} border border-slate-200 text-slate-700 hover:bg-slate-50`}
                >
                  Request recall
                </button>
              )}
              {inField && (
                <button
                  type="button"
                  disabled={act.isPending}
                  onClick={() => run({ kind: "returned", id: band.id })}
                  className={`${btn} bg-teal-600 text-white hover:bg-teal-700`}
                >
                  Mark returned
                </button>
              )}
              {band.status === "returned" && (
                <button
                  type="button"
                  disabled={act.isPending}
                  onClick={() => run({ kind: "restock", id: band.id })}
                  className={`${btn} bg-teal-600 text-white hover:bg-teal-700`}
                >
                  Restock
                </button>
              )}
              {band.status === "in_stock" && (
                <button
                  type="button"
                  onClick={() => setStep("lend")}
                  className={`${btn} bg-teal-600 text-white hover:bg-teal-700`}
                >
                  Lend to a hospital
                </button>
              )}
              {canRetire && (
                <button
                  type="button"
                  onClick={() => setStep("retire")}
                  className={`${btn} border border-red-200 text-red-700 hover:bg-red-50`}
                >
                  Retire
                </button>
              )}
              {band.status === "retired" && (
                <p className="text-sm text-slate-500">
                  This band is retired and cannot be changed.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            History
          </h3>
          {detail.isLoading && (
            <p className="mt-3 text-sm text-slate-500">Loading history…</p>
          )}
          {detail.isError && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              The history could not be loaded.
            </p>
          )}
          {detail.isSuccess && events.length === 0 && (
            <p className="mt-3 text-sm text-slate-500">No history yet.</p>
          )}
          <ol className="mt-3 space-y-3">
            {[...events].reverse().map((e) => (
              <li key={e.id} className="text-sm">
                <p className="font-medium text-slate-900">
                  {EVENT_LABEL[e.type] ?? e.typeLabel ?? e.type}
                </p>
                <p className="text-slate-600">{e.note}</p>
                <p className="text-xs text-slate-400">
                  {new Date(e.at).toLocaleString()}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </aside>
    </div>
  );
}
