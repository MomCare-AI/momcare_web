"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { HospitalPicker } from "@/features/platform-admin/components/HospitalPicker";
import { useDraftInvoice } from "@/features/platform-admin/billing/hooks";
import { lastMonth, thisMonth } from "@/features/platform-admin/billing/words";
import { Modal } from "@/shared/ui/Modal";

/** Drafts one hospital's invoice for one month. The draft is a live preview until it is issued. */
export function DraftInvoiceModal({
  onClose,
  initialHospital,
}: {
  onClose: () => void;
  initialHospital?: { id: string; name: string };
}) {
  const router = useRouter();
  const draft = useDraftInvoice();
  const [hospital, setHospital] = useState<{ id: string; name: string } | null>(
    initialHospital ?? null
  );
  const [month, setMonth] = useState(lastMonth());
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!hospital || !month) return;
    setError(null);
    try {
      const invoice = await draft.mutateAsync({
        organization: hospital.id,
        month,
      });
      router.push(`/platform/billing/invoices/${invoice.id}`);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "The invoice could not be drafted."
      );
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Draft an invoice"
      subtitle="One invoice per hospital per month. A draft shows live figures and changes nothing until it is issued."
    >
      <div style={{ display: "grid", gap: 14 }}>
        <div>
          <div className="mc-label">Hospital</div>
          {hospital ? (
            <div
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <strong>{hospital.name}</strong>
              {!initialHospital && (
                <button
                  type="button"
                  className="mc-btn-ghost mc-btn-sm"
                  onClick={() => setHospital(null)}
                >
                  Choose another
                </button>
              )}
            </div>
          ) : (
            <HospitalPicker
              onPick={setHospital}
              emptyText="Only approved or suspended hospitals can be invoiced."
            />
          )}
        </div>
        <div>
          <label className="mc-label" htmlFor="draft-month">
            Month
          </label>
          <input
            id="draft-month"
            type="month"
            className="mc-input"
            style={{ maxWidth: 200 }}
            max={thisMonth()}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
          <span className="mc-hint">
            It can only be issued once the month has ended and the hospital is
            past its free trial.
          </span>
        </div>
      </div>

      {error && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          marginTop: 18,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={!hospital || !month || draft.isPending}
          onClick={() => void submit()}
        >
          {draft.isPending ? "Drafting…" : "Draft invoice"}
        </button>
      </div>
    </Modal>
  );
}
