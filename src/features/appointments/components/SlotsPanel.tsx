"use client";

import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { addDays, formatClock, formatZoned, todayIn } from "@/shared/lib/zoned";
import { Card, CardBody } from "@/shared/ui/Card";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useSlots, useWithdrawSlot } from "../hooks";
import type { Slot } from "../types";
import { FEATURE_OFF_TEXT, isFeatureOff, zoneFor } from "../words";
import { SlotModal, type LocationChoice, type StaffChoice } from "./SlotModal";

/** Every slot in a date range, for adding, changing and withdrawing availability. */
export function SlotsPanel({
  hospitalZone,
  locations,
  staff,
  canWrite,
  askWho,
}: {
  hospitalZone: string | null;
  locations: LocationChoice[];
  staff: StaffChoice[];
  canWrite: boolean;
  askWho: boolean;
}) {
  const today = todayIn(hospitalZone);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(addDays(today, 13));
  const [who, setWho] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Slot | "new" | null>(null);
  const [withdrawing, setWithdrawing] = useState<Slot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const withdraw = useWithdrawSlot();
  const {
    data,
    isPending,
    isError,
    error: loadError,
  } = useSlots({
    from,
    to,
    staff: who,
    availableOnly: freeOnly,
    page,
  });

  return (
    <>
      <div className="mc-grid-even" style={{ marginBottom: 12 }}>
        <div>
          <label className="mc-label" htmlFor="slots-from">
            From
          </label>
          <input
            id="slots-from"
            type="date"
            className="mc-input"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div>
          <label className="mc-label" htmlFor="slots-to">
            To
          </label>
          <input
            id="slots-to"
            type="date"
            className="mc-input"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {askWho && (
          <div>
            <label className="mc-label" htmlFor="slots-staff">
              Clinician
            </label>
            <select
              id="slots-staff"
              className="mc-input"
              value={who}
              onChange={(e) => {
                setWho(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Everyone</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <label className="mc-check">
          <input
            type="checkbox"
            checked={freeOnly}
            onChange={(e) => {
              setFreeOnly(e.target.checked);
              setPage(1);
            }}
          />
          <span>Only free slots</span>
        </label>
        {canWrite && (
          <button
            type="button"
            className="mc-btn"
            onClick={() => setEditing("new")}
          >
            Add availability
          </button>
        )}
      </div>
      {error && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginBottom: 12 }}
        >
          {error}
        </div>
      )}

      <Card>
        <CardBody>
          {isPending && <RowSkeleton count={4} />}
          {isError && (
            <div className="mc-alert mc-alert-error" role="alert">
              {isFeatureOff(loadError)
                ? FEATURE_OFF_TEXT
                : loadError instanceof Error
                  ? loadError.message
                  : "Could not load the slots."}
            </div>
          )}
          {data && data.results.length === 0 && (
            <EmptyState
              title="No slots in this range"
              text={
                canWrite
                  ? "Add availability so patients can be booked."
                  : "Nobody has added availability here yet."
              }
            />
          )}
          <div className="mc-rows">
            {data?.results.map((s) => {
              const tz = zoneFor(locations, s.location_id, hospitalZone);
              return (
                <div key={s.id} className="mc-row">
                  <div className="mc-row-main">
                    <div className="mc-row-title">
                      {formatZoned(s.starts_at, tz)} –{" "}
                      {formatClock(s.ends_at, tz)}
                    </div>
                    <div className="mc-row-meta">
                      {[
                        s.staff_name,
                        s.location_name,
                        s.appointment_type
                          ? s.appointment_type_display
                          : "Any kind",
                        s.mode === "video" ? "Video call" : "In person",
                        s.notes || null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                  <span
                    className={`mc-badge ${s.is_booked ? "mc-badge-info" : "mc-badge-stable"}`}
                  >
                    {s.is_booked ? "Booked" : "Free"}
                  </span>
                  {canWrite && !s.is_booked && (
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        className="mc-btn-ghost mc-btn-sm"
                        onClick={() => setEditing(s)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="mc-btn-ghost mc-btn-sm"
                        onClick={() => setWithdrawing(s)}
                      >
                        Withdraw
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {data && (
            <Pager
              page={page}
              totalPages={data.total_pages}
              count={data.count}
              onPage={setPage}
            />
          )}
        </CardBody>
      </Card>

      {editing && (
        <SlotModal
          slot={editing === "new" ? undefined : editing}
          locations={locations}
          staff={staff}
          askWho={askWho}
          hospitalZone={hospitalZone}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={!!withdrawing}
        title="Withdraw this slot"
        message="Nobody can book it any more. It stays in the history. A slot someone has booked cannot be withdrawn: cancel the appointment first."
        confirmLabel="Withdraw"
        busy={withdraw.isPending}
        onConfirm={() => {
          if (!withdrawing) return;
          setError(null);
          withdraw.mutate(withdrawing.id, {
            onSuccess: () => setWithdrawing(null),
            onError: (e) => {
              setError(
                e instanceof Error ? e.message : "Could not withdraw the slot."
              );
              setWithdrawing(null);
            },
          });
        }}
        onClose={() => setWithdrawing(null)}
      />
    </>
  );
}
