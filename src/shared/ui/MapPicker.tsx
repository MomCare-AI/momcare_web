"use client";

import "leaflet/dist/leaflet.css";

import { useEffect, useRef } from "react";
import type { LatLngExpression, Map as LeafletMap, Marker } from "leaflet";

export type MapPoint = { lat: number; lng: number };

/** Six decimals is about 10 cm: more than a phone or a map click can mean. */
export const roundCoordinate = (n: number) => Number(n.toFixed(6));

/**
 * A small map to point at a place instead of typing latitude and longitude.
 * A click (or dragging the pin) picks the point; typing in the number boxes
 * beside it moves the pin. The map opens on `value` when there is one, else
 * on `start` (the hospital's own branch), else on the whole world.
 *
 * Map pictures come from OpenStreetMap (its credit is shown on the map, as
 * its licence asks); nothing about the patient is sent there, only which
 * map squares to draw.
 */
export function MapPicker({
  value,
  start,
  onPick,
  label,
}: {
  value: MapPoint | null;
  start?: MapPoint | null;
  onPick: (point: MapPoint) => void;
  label: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const placePin = useRef<((p: MapPoint) => void) | null>(null);
  // The latest props, for the map's own click and drag handlers.
  const latest = useRef({ value, start, onPick });
  useEffect(() => {
    latest.current = { value, start, onPick };
  });

  useEffect(() => {
    let cancelled = false;
    void import("leaflet").then((L) => {
      if (cancelled || !box.current || map.current) return;
      const { value: first, start: home } = latest.current;
      const centre = first ?? home ?? null;
      const m = L.map(box.current).setView(
        centre ? [centre.lat, centre.lng] : [20, 0],
        centre ? 14 : 2
      );
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      }).addTo(m);
      const icon = L.divIcon({
        className: "mc-map-pin",
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });
      const pick = (p: MapPoint) =>
        latest.current.onPick({
          lat: roundCoordinate(p.lat),
          lng: roundCoordinate(p.lng),
        });
      placePin.current = (p: MapPoint) => {
        const at: LatLngExpression = [p.lat, p.lng];
        if (marker.current) {
          marker.current.setLatLng(at);
          return;
        }
        marker.current = L.marker(at, {
          icon,
          draggable: true,
          keyboard: false,
        })
          .addTo(m)
          .on("dragend", (e) => {
            const ll = (e.target as Marker).getLatLng().wrap();
            pick({ lat: ll.lat, lng: ll.lng });
          });
      };
      m.on("click", (e) => {
        const ll = e.latlng.wrap();
        placePin.current?.({ lat: ll.lat, lng: ll.lng });
        pick({ lat: ll.lat, lng: ll.lng });
      });
      if (first) placePin.current(first);
      map.current = m;
      // The map is drawn inside a dialog that has only just opened.
      setTimeout(() => m.invalidateSize(), 0);
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      marker.current = null;
      placePin.current = null;
    };
  }, []);

  // Numbers typed in the boxes move the pin.
  useEffect(() => {
    if (value) placePin.current?.(value);
  }, [value]);

  return (
    <div className="mc-map" ref={box} role="application" aria-label={label} />
  );
}
