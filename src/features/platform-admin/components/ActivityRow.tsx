import {
  Building2,
  Cog,
  CreditCard,
  FileText,
  HeartHandshake,
  History,
  LifeBuoy,
  Megaphone,
  Network,
  Power,
  Receipt,
  SlidersHorizontal,
  Timer,
  UserRound,
  Watch,
  type LucideIcon,
} from "lucide-react";

import { Face } from "@/shared/faces/Face";

import type { ActivityEvent } from "../types";
import type { DotTone } from "../ui/parts";
import { fmtDateTime } from "./format";

const words = (s: string) =>
  s
    .replace(/[._-]+/g, " ")
    .trim()
    .replace(/^./, (c) => c.toUpperCase());

/** "hospital.approve" reads "Hospital: approve"; the server's own names, only spaced out. */
export const actionText = (action: string) => {
  const [subject, ...rest] = action.split(".");
  return rest.length
    ? `${words(subject)}: ${rest.join(" ").replace(/[_-]+/g, " ")}`
    : words(action);
};

export const actorOf = (e: ActivityEvent) =>
  e.actor_name || e.actor_email || "System";

/** A picture for each kind of thing an action can be done to. */
const TARGET: Record<string, { Icon: LucideIcon; tone: DotTone }> = {
  organization: { Icon: Building2, tone: "main" },
  ngo: { Icon: HeartHandshake, tone: "lime" },
  deactivation_request: { Icon: Power, tone: "ink" },
  user: { Icon: UserRound, tone: "soft" },
  platform: { Icon: SlidersHorizontal, tone: "ink" },
  device_model: { Icon: Watch, tone: "green" },
  content: { Icon: FileText, tone: "soft" },
  announcement: { Icon: Megaphone, tone: "lime" },
  support_ticket: { Icon: LifeBuoy, tone: "green" },
  plan: { Icon: CreditCard, tone: "main" },
  invoice: { Icon: Receipt, tone: "main" },
  ip_rule: { Icon: Network, tone: "ink" },
  retention: { Icon: Timer, tone: "soft" },
};

export function TargetDot({ type }: { type: string }) {
  const { Icon, tone } = TARGET[type] ?? { Icon: History, tone: "soft" };
  return (
    <span className="mc-dot" data-tone={tone}>
      <Icon size={20} strokeWidth={1.9} aria-hidden />
    </span>
  );
}

/** Who did it: their character, or a cog when it was the system itself. */
export function ActorFace({
  event,
  size = 42,
}: {
  event: ActivityEvent;
  size?: number;
}) {
  return event.actor_id ? (
    <Face kind="staff" id={event.actor_id} size={size} />
  ) : (
    <span className="mc-dot" style={{ width: size, height: size }}>
      <Cog size={18} strokeWidth={1.9} aria-hidden />
    </span>
  );
}

/** One line of the platform audit log, in a short list. */
export function ActivityRow({ event: e }: { event: ActivityEvent }) {
  return (
    <div className="mc-feed-row">
      <TargetDot type={e.target_type} />
      <span className="mc-feed-text">
        <b title={e.note || undefined}>{actionText(e.action)}</b>
        <span>
          {[
            e.target_label,
            e.organization_name !== e.target_label ? e.organization_name : "",
          ]
            .filter(Boolean)
            .join(" · ") || e.target_type_display}
        </span>
      </span>
      <span className="mc-feed-end">
        <span>{actorOf(e)}</span>
        <span>{fmtDateTime(e.created_at)}</span>
      </span>
    </div>
  );
}
