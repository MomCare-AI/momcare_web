import type {
  Step1Data,
  OrgStep1Data,
  OrgStep2Data,
  OrgStep3Data,
} from "../components/hwSchemas";

import { API_BASE } from "@/core/api/apiBase";

export type WizardFormData = Step1Data &
  OrgStep1Data &
  OrgStep2Data &
  OrgStep3Data;

/** Registration is an application, not a sign-up: the backend issues no tokens
 *  until a platform admin approves the hospital, so there's nothing to store. */
export interface RegisterResponse {
  detail: string;
  status: "pending" | "approved" | "rejected" | "suspended";
  organization_name: string;
  email: string;
}

export interface ApiError {
  field?: string;
  message: string;
}

const firstText = (value: unknown): string | null => {
  if (typeof value === "string") return value || null;
  if (Array.isArray(value)) return firstText(value[0]);
  if (value && typeof value === "object") {
    for (const v of Object.values(value)) {
      const text = firstText(v);
      if (text) return text;
    }
  }
  return null;
};

/** The server's field names, in words a person would use. */
const FIELD_LABEL: Record<string, string> = {
  email: "Email",
  phone: "Phone",
  password: "Password",
  first_name: "First name",
  last_name: "Last name",
  org_name: "Hospital name",
  org_email: "Hospital email",
  org_phone: "Hospital phone",
  license_number: "Licence number",
  postal_code: "Postal code",
  city: "City",
  state: "Province",
  country: "Country",
  address_line1: "Address",
};

/**
 * One sentence from a refusal: the server's own words, led by the field they
 * are about. Before, only five keys were read, so a refused password ("This
 * password is too common."), licence number or postal code all came out as
 * "Registration failed" with no hint which field was wrong.
 */
export function registrationError(body: unknown, status: number): string {
  const b = (body ?? {}) as Record<string, unknown>;
  if (typeof b.detail === "string" && b.detail) return b.detail;
  const nonField = firstText(b.non_field_errors);
  if (nonField) return nonField;
  for (const [field, value] of Object.entries(b)) {
    const text = firstText(value);
    if (!text) continue;
    const label = FIELD_LABEL[field];
    return label ? `${label}: ${text}` : text;
  }
  return status === 429
    ? "Too many attempts. Please wait a moment and try again."
    : "Registration failed. Please try again.";
}

export async function registerHospital(
  form: WizardFormData
): Promise<RegisterResponse> {
  const payload = {
    // Personal — camelCase → snake_case
    first_name: form.firstName,
    last_name: form.lastName,
    email: form.email,
    password: form.password,
    phone: form.phoneNumber ?? "",
    gender: form.gender ?? "",
    // Org identity
    org_name: form.orgName,
    // Org contact
    org_email: form.contactEmail,
    org_phone: form.contactPhone,
    // Org location
    address_line1: form.addressLine1,
    address_line2: form.addressLine2 ?? "",
    city: form.city,
    state: form.stateProvince,
    postal_code: form.postalCode,
    country: form.country,
    license_number: form.licenseNo ?? "",
  };

  const res = await fetch(`${API_BASE}/api/organization/onboard/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(registrationError(body, res.status));
  }

  return res.json() as Promise<RegisterResponse>;
}
