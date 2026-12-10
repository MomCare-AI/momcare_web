"use client";

import { useState } from "react";
import { MapPinned } from "lucide-react";

import { refusalMessages } from "@/core/api/request";
import { Modal } from "@/shared/ui/Modal";

import {
  checkCoordinates,
  coordinateField,
  COORDINATES_WHY,
} from "../coordinates";
import { useSetLocationCoordinates } from "../hooks/useLocations";
import type { Location } from "../types";

interface Props {
  open: boolean;
  onClose: () => void;
  location: Location;
}

/** Where this site is, for an ambulance's arrival estimate. Both numbers, or both empty to clear them. */
export function LocationCoordinatesModal({ open, onClose, location }: Props) {
  const save = useSetLocationCoordinates();
  const [latitude, setLatitude] = useState(coordinateField(location.latitude));
  const [longitude, setLongitude] = useState(
    coordinateField(location.longitude)
  );
  const [problem, setProblem] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const checked = checkCoordinates(latitude, longitude);
    if (!checked.ok) {
      setProblem(checked.problem);
      return;
    }
    setProblem(null);
    save.mutate(
      {
        locationId: location.id,
        latitude: checked.latitude,
        longitude: checked.longitude,
      },
      { onSuccess: onClose }
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Where this site is"
      subtitle={location.name}
      icon={<MapPinned size={17} strokeWidth={2} aria-hidden />}
    >
      <form onSubmit={submit} noValidate>
        <p className="mc-hint" style={{ marginTop: 0 }}>
          {COORDINATES_WHY}
        </p>
        <div className="mc-grid-even">
          <div>
            <label className="mc-label" htmlFor="loc-lat">
              Latitude
            </label>
            <input
              maxLength={12}
              id="loc-lat"
              className="mc-input"
              inputMode="decimal"
              placeholder="24.8607"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
            />
          </div>
          <div>
            <label className="mc-label" htmlFor="loc-lon">
              Longitude
            </label>
            <input
              maxLength={12}
              id="loc-lon"
              className="mc-input"
              inputMode="decimal"
              placeholder="67.0011"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
            />
          </div>
        </div>
        <p className="mc-hint">
          In a map app, press and hold the building and copy the two numbers.
          Leave both empty to take the position off.
        </p>
        {problem && (
          <p className="mc-alert mc-alert-error" role="alert">
            {problem}
          </p>
        )}
        {save.isError && (
          <p className="mc-alert mc-alert-error" role="alert">
            {refusalMessages(save.error, "Could not save the position.").join(
              " "
            )}
          </p>
        )}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 8,
            marginTop: 14,
          }}
        >
          <button
            type="button"
            className="mc-btn-ghost"
            disabled={save.isPending}
            onClick={onClose}
          >
            Cancel
          </button>
          <button type="submit" className="mc-btn" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
