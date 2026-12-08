import { z } from "zod";

import {
  zAddressLine,
  zEmail,
  zOrgName,
  zPersonName,
  zPhone,
  zRegistrationNumber,
} from "@/shared/lib/validation";

import {
  DESIGNATIONS,
  REGISTRATION_AUTHORITIES,
  REGISTRATION_TYPES,
} from "./types";

export const orgInfoSchema = z.object({
  orgName: zOrgName("Organization name"),
  orgEmail: zEmail("Email address"),
  orgPhone: zPhone("Phone number", true),
  website: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^https?:\/\/\S+\.\S+$/.test(v),
      "Enter a full URL, e.g. https://example.org"
    ),
  // Provinces and districts are the platform's own reference rows: the ids go
  // to the server, the names are kept only to show on the review step.
  admin1: z.number({ message: "Select a province" }).int().positive(),
  admin1Name: z.string(),
  admin2: z.number({ message: "Select a district" }).int().positive(),
  admin2Name: z.string(),
  address: zAddressLine("Official address"),
  /** Whole provinces where it works; the server reads a missing district as the entire province. */
  serviceAreas: z
    .array(z.object({ admin1: z.number().int().positive(), label: z.string() }))
    .min(1, "Choose at least one area of operation"),
});

const isoDate = (msg: string) =>
  z
    .string()
    .min(1, msg)
    .refine((v) => !Number.isNaN(Date.parse(v)), "Enter a valid date");

export const legalSchema = z
  .object({
    authority: z.enum(REGISTRATION_AUTHORITIES, {
      message: "Select the registration authority",
    }),
    registrationType: z.enum(REGISTRATION_TYPES, {
      message: "Select the registration type",
    }),
    registrationNumber: zRegistrationNumber("Registration number"),
    registrationDate: isoDate("Registration date is required").refine(
      (v) => Date.parse(v) <= Date.now(),
      "Registration date cannot be in the future"
    ),
    expiryDate: z.string(),
    ntn: z.string().trim().max(50, "Max 50 characters"),
  })
  .refine(
    (d) =>
      d.expiryDate === "" ||
      Date.parse(d.expiryDate) >= Date.parse(d.registrationDate),
    {
      message: "Expiry cannot be before the registration date",
      path: ["expiryDate"],
    }
  );

export const CNIC_PATTERN = /^\d{5}-\d{7}-\d$/;

/** Formats digits as XXXXX-XXXXXXX-X while typing. */
export function formatCnic(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 13);
  if (d.length <= 5) return d;
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
}

export const representativeSchema = z.object({
  repName: zPersonName("Full name"),
  cnic: z.string().trim().regex(CNIC_PATTERN, "Use the format XXXXX-XXXXXXX-X"),
  designation: z.enum(DESIGNATIONS, { message: "Select a designation" }),
  repEmail: zEmail("Email address"),
  repPhone: zPhone("Phone number", true),
});

export type OrgInfoData = z.infer<typeof orgInfoSchema>;
export type LegalData = z.infer<typeof legalSchema>;
export type RepresentativeData = z.infer<typeof representativeSchema>;

export type NgoRegistrationData = OrgInfoData & LegalData & RepresentativeData;
