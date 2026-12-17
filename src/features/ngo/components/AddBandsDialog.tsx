"use client";

import { useEffect, useRef } from "react";

import { useAddBands } from "../hooks/useNgoBands";
import { btnGhost, btnPrimary } from "./ui";

/** Registers a batch of new NGO-owned bands. Serials are assigned automatically. */
export function AddBandsDialog({ onClose }: { onClose: () => void }) {
  const add = useAddBands();
  const batchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    batchRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    add.mutate(
      {
        batch: String(form.get("batch") ?? ""),
        quantity: Number(form.get("quantity")),
      },
      { onSuccess: onClose }
    );
  };

  const field =
    "w-full rounded-xl border border-slate-300 bg-white px-3 py-[9px] text-sm text-slate-900 shadow-[var(--shadow-control)] outline-none hover:border-[var(--c-border-strong)] focus:border-teal-600 focus:shadow-[var(--ring-focus)] focus-visible:outline-none";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="mc-ngo-backdrop absolute inset-0"
        onClick={onClose}
        aria-hidden
      />
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-bands-title"
        className="relative w-full max-w-md space-y-4 rounded-2xl bg-white p-6 mc-ngo-dialog-panel"
      >
        <h2 id="add-bands-title" className="text-lg font-bold text-slate-900">
          Add bands
        </h2>
        <p className="text-sm text-slate-500">
          New bands join your stock. Serial numbers are assigned automatically.
        </p>

        <div>
          <label
            htmlFor="batch"
            className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Batch label
          </label>
          <input
            maxLength={40}
            ref={batchRef}
            id="batch"
            name="batch"
            placeholder="e.g. 2026-C"
            required
            className={field}
          />
        </div>

        <div>
          <label
            htmlFor="quantity"
            className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Quantity
          </label>
          <input
            id="quantity"
            name="quantity"
            type="number"
            min={1}
            max={200}
            defaultValue={10}
            required
            className={field}
          />
        </div>

        {add.error && (
          <p
            role="alert"
            className="rounded-xl border border-[var(--c-high-border)] bg-[var(--c-high-soft)] px-4 py-3 text-sm text-[var(--c-high-text)]"
          >
            {add.error.message}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={btnGhost}>
            Cancel
          </button>
          <button type="submit" disabled={add.isPending} className={btnPrimary}>
            {add.isPending ? "Adding…" : "Add bands"}
          </button>
        </div>
      </form>
    </div>
  );
}
