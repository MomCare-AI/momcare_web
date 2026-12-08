import type { ActivityEvent } from "../types";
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

/** One line of the platform audit log. */
export function ActivityRow({ event: e }: { event: ActivityEvent }) {
  const who = e.actor_name || e.actor_email || "System";
  return (
    <div className="mc-row">
      <div className="mc-row-main">
        <div className="mc-row-title">
          {actionText(e.action)}
          {e.target_label && <> · {e.target_label}</>}
        </div>
        <div className="mc-row-meta">
          {who} · {e.target_type_display} · {fmtDateTime(e.created_at)}
          {e.organization_name && e.organization_name !== e.target_label && (
            <> · {e.organization_name}</>
          )}
        </div>
        {e.note && (
          <div className="mc-row-meta" style={{ marginTop: 4 }}>
            Note: {e.note}
          </div>
        )}
      </div>
    </div>
  );
}
