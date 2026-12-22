import {
  Ambulance,
  ArrowLeftRight,
  BellRing,
  CalendarDays,
  ClipboardList,
  FlaskConical,
  HeartHandshake,
  LifeBuoy,
  ListChecks,
  MessageCircleHeart,
  Receipt,
  Upload,
  UserPlus,
  UserRound,
  Watch,
  Bell,
  type LucideIcon,
} from "lucide-react";

import type { ChartTone, Slice } from "@/shared/ui/charts";

import type { StaffNotification } from "./types";

type DotTone = "main" | "lime" | "green" | "ink" | "soft" | "high" | "medium";

/** What a notification is about, drawn: an alert or an emergency in the
 *  clinical red, every other kind in the one soft blue circle, so the icon
 *  says what it is about and the colour only says "clinical". */
const KINDS: Record<string, { icon: LucideIcon; tone: DotTone }> = {
  alert: { icon: BellRing, tone: "high" },
  emergency: { icon: Ambulance, tone: "high" },
  lab_review: { icon: FlaskConical, tone: "soft" },
  patient: { icon: UserRound, tone: "soft" },
  device: { icon: Watch, tone: "soft" },
  appointment: { icon: CalendarDays, tone: "soft" },
  symptom_report: { icon: MessageCircleHeart, tone: "soft" },
  task: { icon: ListChecks, tone: "soft" },
  handover: { icon: ClipboardList, tone: "soft" },
  patient_transfer: { icon: ArrowLeftRight, tone: "soft" },
  import_job: { icon: Upload, tone: "soft" },
  join_request: { icon: UserPlus, tone: "soft" },
  community_referral: { icon: HeartHandshake, tone: "soft" },
  support_ticket: { icon: LifeBuoy, tone: "soft" },
  invoice: { icon: Receipt, tone: "soft" },
};

export const kindOf = (n: Pick<StaffNotification, "target">) =>
  KINDS[n.target?.kind ?? ""] ?? { icon: Bell, tone: "soft" as const };

const TONES: ChartTone[] = ["main", "soft", "ink", "none"];

/** The page's notifications by type, in the server's words, the most frequent first. */
export function typeShare(rows: StaffNotification[]): Slice[] {
  const types = new Map<string, { label: string; value: number }>();
  for (const n of rows) {
    const type = types.get(n.notification_type) ?? {
      label: n.notification_type_display,
      value: 0,
    };
    type.value += 1;
    types.set(n.notification_type, type);
  }
  return [...types]
    .sort((a, b) => b[1].value - a[1].value)
    .map(([key, type], i) => ({
      key,
      ...type,
      tone: TONES[i % TONES.length],
    }));
}
