"use client";

import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { addDays, formatClock, formatZoned, todayIn } from "@/shared/lib/zoned";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useSlots } from "../hooks";
import type { Slot } from "../types";
import { FEATURE_OFF_TEXT, isFeatureOff, zoneFor } from "../words";

/** Free slots in the next two weeks; she, or the staff booking for her, picks one. */
export function SlotPicker({
  value,
  onChange,
  hospitalZone,
  locations,
  staffId,
}: {
  value: Slot | null;
  onChange: (slot: Slot) => void;
  hospitalZone: string | null;
  locations: { id: string; timezone: string }[] | undefined;
  /** Narrow to one clinician (a reschedule keeps the same person by default). */
  staffId?: string;
}) {
  const [page, setPage] = useState(1);
  const from = todayIn(hospitalZone);
  const { data, isPending, isError, error } = useSlots({
    from,
    to: addDays(from, 13),
    staff: staffId ?? "",
    availableOnly: true,
    page,
  });

  if (isPending) return <RowSkeleton count={3} />;
  if (isError) {
    return (
      <div className="mc-alert mc-alert-error" role="alert">
        {isFeatureOff(error)
          ? FEATURE_OFF_TEXT
          : error instanceof Error
            ? error.message
            : "Could not load the free slots."}
      </div>
    );
  }
  if (data.results.length === 0) {
    return (
      <EmptyState
        title="No free slots in the next two weeks"
        text="Add availability in the Availability tab first."
      />
    );
  }
  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
      <legend className="mc-label">Free slots, next 14 days</legend>
      <div
        role="radiogroup"
        aria-label="Free slots"
        className="overflow-hidden rounded-[var(--r-control)] border border-[var(--c-border)]"
      >
        {data.results.map((s) => {
          const tz = zoneFor(locations, s.location_id, hospitalZone);
          const checked = value?.id === s.id;
          return (
            <label
              key={s.id}
              className="mc-row cursor-pointer transition-colors duration-150 hover:bg-[var(--c-ground)] has-[:checked]:bg-[var(--c-teal-wash)]"
            >
              <input
                type="radio"
                name="slot"
                checked={checked}
                onChange={() => onChange(s)}
                className="accent-[var(--c-teal)]"
                aria-label={`${formatZoned(s.starts_at, tz)} with ${s.staff_name}`}
              />
              <div className="mc-row-main">
                <div className="mc-row-title tabular-nums">
                  {formatZoned(s.starts_at, tz)} – {formatClock(s.ends_at, tz)}
                </div>
                <div className="mc-row-meta">
                  {[
                    s.staff_name,
                    s.location_name,
                    s.appointment_type
                      ? s.appointment_type_display
                      : "Any type",
                    s.mode === "video" ? "Video call" : "In person",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              </div>
            </label>
          );
        })}
      </div>
      <Pager
        page={page}
        totalPages={data.total_pages}
        count={data.count}
        onPage={setPage}
      />
    </fieldset>
  );
}
