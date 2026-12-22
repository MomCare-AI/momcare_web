import {
  Bell,
  ClipboardCheck,
  FileText,
  LifeBuoy,
  Package,
  Send,
  Siren,
  Watch,
  type LucideIcon,
} from "lucide-react";

import type { NgoNotification } from "./api";

/** The page a notice points to, by the kind of thing it is about. */
const PAGE: Record<string, string> = {
  band_application: "/ngo/applications",
  emergency: "/ngo/emergencies",
  task: "/ngo/tasks",
  support_ticket: "/ngo/support",
  device: "/ngo/bands",
  ngo: "/ngo/settings",
};

export const pageOf = (n: NgoNotification): string | null =>
  (n.target && PAGE[n.target.kind]) ?? null;

/** An icon for a notice, read from its type's words. */
export function iconOf(type: string): LucideIcon {
  if (/emergenc|sos/.test(type)) return Siren;
  if (/application/.test(type)) return FileText;
  if (/band|device|battery/.test(type)) return Watch;
  if (/referral/.test(type)) return Send;
  if (/supply|stock/.test(type)) return Package;
  if (/task/.test(type)) return ClipboardCheck;
  if (/support|ticket/.test(type)) return LifeBuoy;
  return Bell;
}

/** Notices by calendar day, newest day first, in the order they came. */
export function byDay(
  notices: NgoNotification[]
): { day: string; notices: NgoNotification[] }[] {
  const days: { day: string; notices: NgoNotification[] }[] = [];
  for (const n of notices) {
    const d = new Date(n.created_at);
    const day = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const last = days.at(-1);
    if (last?.day === day) last.notices.push(n);
    else days.push({ day, notices: [n] });
  }
  return days;
}
