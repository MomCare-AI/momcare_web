"use client";

import { Watch } from "lucide-react";

import { Modal } from "@/shared/ui/Modal";
import { useAddBands } from "../hooks/useNgoBands";
import { ErrorNote, btnGhost, btnPrimary, field, label } from "./ui";

/** Registers a batch of new NGO-owned bands. Serials are assigned automatically. */
export function AddBandsDialog({ onClose }: { onClose: () => void }) {
  const add = useAddBands();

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

  return (
    <Modal
      open
      onClose={onClose}
      title="Add bands"
      subtitle="New bands join your stock. Serial numbers are assigned automatically."
      icon={<Watch size={18} strokeWidth={1.9} aria-hidden />}
    >
      <form onSubmit={submit} className="ngo-form">
        <label className={label}>
          Batch label
          <input
            maxLength={40}
            name="batch"
            placeholder="e.g. 2026-C"
            required
            className={field}
          />
        </label>
        <label className={label}>
          Quantity
          <input
            name="quantity"
            type="number"
            min={1}
            max={200}
            defaultValue={10}
            required
            className={field}
          />
        </label>
        {add.error && (
          <div className="ngo-wide">
            <ErrorNote error={add.error} />
          </div>
        )}
        <div className="mc-modal-actions ngo-wide">
          <button type="button" onClick={onClose} className={btnGhost}>
            Cancel
          </button>
          <button type="submit" disabled={add.isPending} className={btnPrimary}>
            {add.isPending ? "Adding…" : "Add bands"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
