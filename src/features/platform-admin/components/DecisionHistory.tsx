import { Card, CardHeader } from "@/shared/ui/Card";

import type { Decision } from "../types";
import { emailLabel, fmtDateTime } from "./format";

/** Every decision on a hospital, newest first: who, what, when, and whether the email went. */
export function DecisionHistory({ decisions }: { decisions: Decision[] }) {
  return (
    <Card style={{ marginBottom: 16 }}>
      <CardHeader>
        <div className="mc-card-title">Decision history</div>
      </CardHeader>
      {decisions.length === 0 ? (
        <p className="mc-hint" style={{ padding: "0 20px 16px" }}>
          No decisions yet.
        </p>
      ) : (
        <div className="mc-rows">
          {decisions.map((d) => (
            <div key={d.id} className="mc-row">
              <div className="mc-row-main">
                <div className="mc-row-title">
                  {d.action_display}
                  <span
                    className="mc-hint"
                    style={{ display: "inline", marginLeft: 8 }}
                  >
                    {d.from_status} → {d.to_status}
                  </span>
                </div>
                <div className="mc-row-meta">
                  {d.decided_by_name || d.decided_by_email || "—"} ·{" "}
                  {fmtDateTime(d.created_at)}
                  {emailLabel(d.email_status) && (
                    <> · {emailLabel(d.email_status)}</>
                  )}
                </div>
                {d.note && (
                  <div className="mc-row-meta" style={{ marginTop: 4 }}>
                    Note: {d.note}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
