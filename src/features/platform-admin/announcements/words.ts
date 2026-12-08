import {
  PORTALS,
  ROLES,
  SEVERITIES,
  type Announcement,
  type AnnouncementStatus,
  type Severity,
} from "./types";

export const STATUS_BADGE: Record<AnnouncementStatus, string> = {
  draft: "mc-badge mc-badge-neutral",
  published: "mc-badge mc-badge-stable",
  withdrawn: "mc-badge mc-badge-medium",
};

export const SEVERITY_BADGE: Record<Severity, string> = {
  info: "mc-badge mc-badge-info",
  warning: "mc-badge mc-badge-medium",
  maintenance: "mc-badge mc-badge-neutral",
};

export const severityWords = (s: Severity) =>
  SEVERITIES.find((x) => x.value === s)?.label ?? s;

/** Who it reaches, in one line: places, then the narrowing by role, hospital or NGO. */
export function audienceWords(a: Announcement): string {
  const places = a.audience_portals
    .map((p) => PORTALS.find((x) => x.value === p)?.label ?? p)
    .join(", ");
  const parts = [places || "Nobody chosen"];
  if (a.audience_roles.length > 0)
    parts.push(
      `only ${a.audience_roles
        .map((r) => ROLES.find((x) => x.value === r)?.label ?? r)
        .join(", ")}`
    );
  if (a.organization_ids.length > 0)
    parts.push(
      `${a.organization_ids.length} ${a.organization_ids.length === 1 ? "hospital" : "hospitals"} only`
    );
  if (a.ngo_ids.length > 0)
    parts.push(
      `${a.ngo_ids.length} ${a.ngo_ids.length === 1 ? "NGO" : "NGOs"} only`
    );
  return parts.join(" · ");
}
