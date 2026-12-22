import {
  Check,
  CircleSlash,
  Eye,
  History,
  RotateCcw,
  X,
  type LucideIcon,
} from "lucide-react";

import type { Decision } from "../types";
import { NoChart, Panel, type DotTone } from "../ui/parts";
import { emailLabel, fmtDateTime } from "./format";
import s from "./history.module.css";

const LOOK: Record<string, { Icon: LucideIcon; tone: DotTone }> = {
  approve: { Icon: Check, tone: "lime" },
  start_review: { Icon: Eye, tone: "soft" },
  reactivate: { Icon: RotateCcw, tone: "green" },
  suspend: { Icon: CircleSlash, tone: "ink" },
  reject: { Icon: X, tone: "high" },
};

/** Every decision on a hospital, newest first: who, what, when, and whether the email went. */
export function DecisionHistory({ decisions }: { decisions: Decision[] }) {
  return (
    <Panel title="Decision history" count={decisions.length || undefined}>
      {decisions.length === 0 ? (
        <NoChart>No decisions yet.</NoChart>
      ) : (
        <ol className={s.line}>
          {decisions.map((d) => {
            const { Icon, tone } = LOOK[d.action] ?? {
              Icon: History,
              tone: "soft",
            };
            return (
              <li key={d.id}>
                <span className="mc-dot" data-tone={tone}>
                  <Icon size={17} strokeWidth={2.2} aria-hidden />
                </span>
                <div className={s.text}>
                  <p className={s.title}>
                    {d.action_display}
                    <span>
                      {d.from_status} → {d.to_status}
                    </span>
                  </p>
                  <p className={s.meta}>
                    {d.decided_by_name || d.decided_by_email || "—"} ·{" "}
                    {fmtDateTime(d.created_at)}
                    {emailLabel(d.email_status) && (
                      <> · {emailLabel(d.email_status)}</>
                    )}
                  </p>
                  {d.note && <p className={s.note}>Note: {d.note}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Panel>
  );
}
