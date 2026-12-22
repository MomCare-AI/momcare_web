import type { AxisBar } from "@/shared/ui/charts";
import {
  CREW_ROLES,
  VEHICLE_TYPES,
  type Ambulance,
  type CrewMember,
} from "./types";

/** `Attock, Punjab`, or nothing when no base is on record. */
export const baseOf = (a: Ambulance) =>
  [a.base_area.district, a.base_area.province].filter(Boolean).join(", ");

const byStatus = (list: Ambulance[]) =>
  (["available", "busy", "off"] as const).map((key) => ({
    key,
    value: list.filter((a) => a.status === key).length,
  }));

/** The fleet by kind of vehicle or by where it is based, split by status. */
export function fleetBars(fleet: Ambulance[], by: "type" | "base"): AxisBar[] {
  if (by === "type")
    return VEHICLE_TYPES.map((t) => {
      const own = fleet.filter((a) => a.vehicle_type === t.value);
      return {
        key: t.value,
        label: SHORT_TYPE[t.value],
        title: t.label,
        parts: byStatus(own),
      };
    });
  const bases = [...new Set(fleet.map((a) => a.base_area.district ?? ""))];
  return bases
    .map((base) => ({
      key: base || "none",
      label: base || "No base given",
      parts: byStatus(
        fleet.filter((a) => (a.base_area.district ?? "") === base)
      ),
    }))
    .sort((a, b) => total(b) - total(a));
}

const SHORT_TYPE: Record<Ambulance["vehicle_type"], string> = {
  bls: "Basic",
  als: "Advanced",
  patient_transport: "Transport",
  other: "Other",
};

const total = (bar: AxisBar) => bar.parts.reduce((n, p) => n + p.value, 0);

const SHORT_ROLE: Partial<Record<CrewMember["role"], string>> = {
  emt: "EMT",
};

/** The crew by role: on an ambulance, or not assigned to one yet. */
export function roleBars(crew: CrewMember[]): AxisBar[] {
  return CREW_ROLES.map((r) => {
    const own = crew.filter((m) => m.role === r.value);
    const on = own.filter((m) => m.ambulance_id).length;
    return {
      key: r.value,
      label: SHORT_ROLE[r.value] ?? r.label,
      title: r.label,
      parts: [
        { key: "on", value: on },
        { key: "free", value: own.length - on },
      ],
    };
  });
}
