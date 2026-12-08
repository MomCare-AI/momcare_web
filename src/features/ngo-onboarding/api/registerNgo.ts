import { API_BASE } from "@/core/api/apiBase";
import { validateDocumentFile } from "@/shared/registration/documents";

import { REQUIRED_DOCUMENT_TYPES, type NgoDocumentInput } from "../types";
import type { NgoRegistrationData } from "../schemas";

/** What the server says back when it accepts an application (nothing is created but a pending application). */
export interface NgoSubmitResult {
  id: string;
  status: string;
  name: string;
  email: string;
  documents: string[];
}

/** The server's field names, in words a person would use. */
const FIELD_LABEL: Record<string, string> = {
  name: "Organization name",
  email: "Official email",
  phone: "Official phone",
  website: "Website",
  admin1: "Province",
  admin2: "District",
  address: "Official address",
  registration_authority: "Registration authority",
  registration_type: "Registration type",
  registration_number: "Registration number",
  registration_date: "Registration date",
  registration_expiry_date: "Expiry date",
  ntn: "NTN / tax number",
  rep_name: "Representative name",
  rep_national_id: "Representative CNIC",
  rep_designation: "Representative designation",
  rep_email: "Representative email",
  rep_phone: "Representative phone",
  service_areas: "Areas of operation",
  declaration_accepted: "Declaration",
  registration_certificate: "Registration certificate",
  authorization_letter: "Authorization letter",
  incorporation_certificate: "Incorporation certificate",
  renewal_certificate: "Renewal certificate",
  ntn_document: "NTN document",
  other: "Supporting document",
};

const firstText = (value: unknown): string | null => {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return firstText(value[0]);
  if (value && typeof value === "object") {
    for (const v of Object.values(value)) {
      const text = firstText(v);
      if (text) return text;
    }
  }
  return null;
};

/** One sentence from a refusal: the server's own words, led by the field they are about. */
export function ngoApplicationError(body: unknown, status: number): string {
  const b = (body ?? {}) as Record<string, unknown>;
  if (typeof b.detail === "string" && b.detail) return b.detail;
  for (const [field, value] of Object.entries(b)) {
    const text = firstText(value);
    if (!text) continue;
    const label = FIELD_LABEL[field.replace(/\[\d+\]$/, "")];
    return label ? `${label}: ${text}` : text;
  }
  return status === 429
    ? "Too many attempts. Please wait a moment and try again."
    : "Registration failed. Please try again.";
}

/** The public multipart application. It creates a pending application only: no account, no sign-in. */
export async function submitNgoApplication(
  data: NgoRegistrationData,
  documents: NgoDocumentInput[]
): Promise<NgoSubmitResult> {
  // The server checks everything again; these catch an obvious gap before an upload.
  for (const type of REQUIRED_DOCUMENT_TYPES) {
    if (!documents.some((d) => d.type === type)) {
      throw new Error("Upload every required document before submitting.");
    }
  }
  for (const d of documents) {
    const problem = validateDocumentFile(d.file);
    if (problem) throw new Error(`${d.file.name}: ${problem}`);
  }

  const form = new FormData();
  const put = (key: string, value: string | number) =>
    form.append(key, String(value));

  put("name", data.orgName);
  put("email", data.orgEmail);
  put("phone", data.orgPhone);
  put("website", data.website);
  put("country_code", "PK");
  put("admin1", data.admin1);
  put("admin2", data.admin2);
  put("address", data.address);
  put("registration_authority", data.authority);
  put("registration_type", data.registrationType);
  put("registration_number", data.registrationNumber);
  put("registration_date", data.registrationDate);
  if (data.expiryDate) put("registration_expiry_date", data.expiryDate);
  put("ntn", data.ntn);
  put("rep_name", data.repName);
  put("rep_national_id", data.cnic);
  put("rep_designation", data.designation);
  put("rep_email", data.repEmail);
  put("rep_phone", data.repPhone);
  put(
    "service_areas",
    JSON.stringify(
      data.serviceAreas.map((a) => ({ admin1: a.admin1, admin2: null }))
    )
  );
  put("declaration_accepted", "true");
  // Each file goes under its document type; the server keeps one per type.
  for (const d of documents) form.append(d.type, d.file, d.file.name);

  let res: Response;
  try {
    // No Content-Type header: the browser adds the multipart boundary itself.
    res = await fetch(`${API_BASE}/api/ngo-applications/`, {
      method: "POST",
      body: form,
    });
  } catch {
    throw new Error(
      "Could not reach the server. Check your connection and try again."
    );
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(ngoApplicationError(body, res.status));
  return body as NgoSubmitResult;
}
