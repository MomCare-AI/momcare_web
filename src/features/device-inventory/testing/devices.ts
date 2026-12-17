import type { Device } from "@/features/monitoring/types";

const base: Device = {
  id: "d1",
  serial_number: "MC-2026-0413",
  status: "in_stock",
  status_display: "In stock",
  acquisition: "",
  acquisition_display: "",
  assigned_pregnancy: null,
  wearer_name: "",
  is_assigned: false,
  assigned_at: null,
  notes: "",
  is_ngo_owned: false,
};

export const IN_STOCK: Device = base;
export const WORN: Device = {
  ...base,
  id: "d2",
  serial_number: "MC-2026-0500",
  status: "assigned",
  status_display: "Assigned",
  assigned_pregnancy: "p1",
  wearer_name: "Ayesha Khan",
  wearer_patient_id: "pat-1",
  is_assigned: true,
};
export const FAULTY: Device = {
  ...base,
  id: "d3",
  serial_number: "MC-2026-0777",
  status: "faulty",
  status_display: "Faulty",
};
export const NGO_BAND: Device = {
  ...base,
  id: "d4",
  serial_number: "NGO-0042",
  status: "assigned",
  status_display: "Assigned",
  assigned_pregnancy: "p2",
  wearer_name: "Bushra Ali",
  is_assigned: true,
  is_ngo_owned: true,
};

export const COVERAGE = {
  device_id: "d2",
  timezone: "Asia/Karachi",
  months: [
    { month: "2026-12", reading_days: 7, windows: 310 },
    { month: "2026-11", reading_days: 30, windows: 1900 },
    { month: "2026-10", reading_days: 0, windows: 0 },
  ],
};
