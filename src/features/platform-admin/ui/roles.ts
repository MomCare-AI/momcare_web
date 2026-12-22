/** Every role an account can have, in the console's words. */
export const ROLES = [
  { value: "platform_admin", label: "Platform admin" },
  { value: "hospital_admin", label: "Hospital admin" },
  { value: "provider", label: "Provider" },
  { value: "nurse", label: "Nurse" },
  { value: "care_manager", label: "Care manager" },
  { value: "patient", label: "Patient" },
  { value: "ngo_admin", label: "NGO admin" },
  { value: "ngo_coordinator", label: "NGO coordinator" },
  { value: "ngo_field_worker", label: "NGO field worker" },
  { value: "family_member", label: "Family member" },
];

/** The role's name; for a role not listed here, the server's own code spaced
 *  out. An account whose role was never set is counted under "none". */
export const roleLabel = (code: string) =>
  !code || code.toLowerCase() === "none"
    ? "No role yet"
    : (ROLES.find((r) => r.value === code)?.label ??
      code.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()));
