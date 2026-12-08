import type { Location } from "../types";

export const SITE: Location = {
  id: "l1",
  name: "City Hospital, Gulshan",
  timezone: "Asia/Karachi",
  phone: "",
  email: "",
  address_line1: "Block 4",
  address_line2: "",
  city: "Karachi",
  state: "Sindh",
  postal_code: "",
  country: "Pakistan",
  location_manager: "u9",
  location_manager_name: "Dr Sana Malik",
  date_format: "",
  effective_date_format: "DD/MM/YYYY",
  is_active: true,
  deactivated_at: null,
  deactivation_reason: "",
  latitude: null,
  longitude: null,
  active_patient_count: 12,
  created_at: "2026-01-05T08:00:00Z",
  updated_at: "2026-01-05T08:00:00Z",
};

export const LOCATED: Location = {
  ...SITE,
  latitude: "24.860700",
  longitude: "67.001100",
};
