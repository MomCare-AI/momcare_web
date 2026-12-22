import type { Device } from "@/features/monitoring/types";
import { latestRisk, type PatientListItem } from "@/features/patients/types";
import type { StaffMember } from "@/features/staff/hooks/useStaff";
import type { AxisBar, ChartTone, Slice } from "@/shared/ui/charts";

/** How what is on screen splits, for the cards beside the three lookups. */

export const riskKey = (p: PatientListItem) => latestRisk(p) ?? "none";

export function riskShare(rows: PatientListItem[]): Slice[] {
  const count = (key: string) => rows.filter((p) => riskKey(p) === key).length;
  return [
    { key: "high", label: "High", tone: "high", value: count("high") },
    { key: "medium", label: "Medium", tone: "medium", value: count("medium") },
    { key: "low", label: "Low", tone: "low", value: count("low") },
    { key: "none", label: "Not assessed", tone: "none", value: count("none") },
  ];
}

const DEVICE_TONES: Record<Device["status"], ChartTone> = {
  assigned: "main",
  in_stock: "lime",
  returned: "ink",
  faulty: "high",
  lost: "medium",
};

/** Only the states the hospital's bands are really in, in the server's words. */
export function deviceShare(devices: Device[]): Slice[] {
  return (Object.keys(DEVICE_TONES) as Device["status"][])
    .map((status) => {
      const here = devices.filter((d) => d.status === status);
      return {
        key: status,
        label: here[0]?.status_display ?? status,
        value: here.length,
        tone: DEVICE_TONES[status],
      };
    })
    .filter((x) => x.value > 0);
}

const ROLE_TONES: ChartTone[] = ["main", "lime", "ink", "green", "soft"];

/** Staff by role, the largest group first. */
export function roleShare(staff: StaffMember[]): Slice[] {
  const roles = new Map<string, { label: string; value: number }>();
  for (const person of staff) {
    const role = roles.get(person.role_code) ?? {
      label: person.role_name,
      value: 0,
    };
    role.value += 1;
    roles.set(person.role_code, role);
  }
  return [...roles]
    .sort((a, b) => b[1].value - a[1].value)
    .map(([key, role], i) => ({
      key,
      ...role,
      tone: ROLE_TONES[i % ROLE_TONES.length],
    }));
}

/** People at each location, busiest first; somebody at two counts at both. */
export function placeCounts(
  staff: StaffMember[],
  nameOf: (id: string) => string | null
): { key: string; label: string; value: number }[] {
  const places = new Map<string, { label: string; value: number }>();
  const add = (key: string, label: string) => {
    const place = places.get(key) ?? { label, value: 0 };
    place.value += 1;
    places.set(key, place);
  };
  for (const person of staff) {
    const known = person.location_ids.filter((id) => nameOf(id));
    for (const id of known) add(id, nameOf(id)!);
    if (known.length === 0) add("none", "No location set");
  }
  return [...places]
    .map(([key, place]) => ({ key, ...place }))
    .sort((a, b) => b.value - a.value);
}

const WEEK_BANDS = [
  { key: "1", label: "0–12", to: 12 },
  { key: "2", label: "13–20", to: 20 },
  { key: "3", label: "21–28", to: 28 },
  { key: "4", label: "29–36", to: 36 },
  { key: "5", label: "37+", to: Infinity },
];

/** Completed weeks, read from the "28w 3d" the list carries; null with no current pregnancy. */
export function weeksOf(p: PatientListItem): number | null {
  const m = /^\s*(\d+)\s*w/i.exec(p.gestational_age_display ?? "");
  return m ? Number(m[1]) : null;
}

/** Current pregnancies by how far along they are. */
export function weekBars(rows: PatientListItem[]): AxisBar[] {
  const weeks = rows.map(weeksOf).filter((w): w is number => w !== null);
  return WEEK_BANDS.map(({ key, label, to }, i) => ({
    key,
    label,
    title: `Weeks ${label}`,
    parts: [
      {
        key: "all",
        value: weeks.filter(
          (w) => w <= to && (i === 0 || w > WEEK_BANDS[i - 1].to)
        ).length,
      },
    ],
  }));
}

/** At or under this a band needs charging. */
export const LOW_BATTERY = 20;

/** Bands by the charge they last reported; the ones that never did are left out. */
export function batteryBars(devices: Device[]): AxisBar[] {
  const charges = devices
    .map((d) => d.battery_pct)
    .filter((b): b is number => b != null);
  return [20, 40, 60, 80, 100].map((to) => {
    const from = to === 20 ? 0 : to - 19;
    const value = charges.filter((b) => b >= from && b <= to).length;
    const low = to <= LOW_BATTERY;
    return {
      key: String(to),
      label: `${from}–${to}%`,
      title: `Battery ${from}–${to}%`,
      parts: [{ key: low ? "low" : "ok", value }],
    };
  });
}
