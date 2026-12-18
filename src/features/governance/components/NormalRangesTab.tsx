"use client";

import { useState } from "react";

import { SafetyNetReference } from "@/features/data-bounds/components/SafetyNetReference";
import { DataBoundsEditor } from "@/features/data-bounds/components/DataBoundsEditor";
import type { BoundScope } from "@/features/data-bounds/types";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { SelectField } from "@/shared/ui/SelectField";

/**
 * Hospital-wide normal ranges, or one branch's own (which override the
 * hospital's for patients at that branch). A patient's own ranges are set on
 * her Risk tab. Hospital admins only; the same page already gates the tab.
 */
export function NormalRangesTab() {
  const { data: locations } = useLocations();
  const [locationId, setLocationId] = useState("");

  const scope: BoundScope = locationId
    ? { level: "location", id: locationId }
    : { level: "organization" };
  const list = locations?.results ?? [];

  return (
    <>
      <div className="mc-card-body" style={{ paddingBottom: 0 }}>
        <label className="mc-label" htmlFor="ranges-scope">
          Ranges for
        </label>
        <SelectField
          id="ranges-scope"
          className="mc-input"
          style={{ maxWidth: 320 }}
          value={locationId}
          onChange={(e) => setLocationId(e.target.value)}
        >
          <option value="">The whole hospital</option>
          {list.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </SelectField>
      </div>
      {/* Remount per level so one level's unsaved edits never show on another. */}
      <DataBoundsEditor
        key={locationId || "hospital"}
        scope={scope}
        canEdit
        title={locationId ? "Branch normal ranges" : "Hospital normal ranges"}
      />
      <SafetyNetReference />
    </>
  );
}
