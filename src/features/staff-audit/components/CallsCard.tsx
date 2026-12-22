import {
  Figure,
  Figures,
  NoFigures,
  Panel,
} from "@/features/reports/components/Panel";
import { ShareRows } from "@/shared/ui/charts";

import type { StaffAuditReport } from "../types";

/** Calls in the period: who was reached, and how often that is. */
export function CallsCard({
  report,
  periodDays,
}: {
  report: StaffAuditReport;
  periodDays: number;
}) {
  const {
    two_way_count: reached,
    voicemail_count: voicemail,
    call_success_rate: success,
  } = report.call_outcomes;
  const perDay = (n: number) => (n / periodDays).toFixed(1);
  return (
    <Panel title="Calls to patients">
      {reached + voicemail === 0 ? (
        <NoFigures>No calls logged in this period.</NoFigures>
      ) : (
        <ShareRows
          label="Calls by outcome"
          slices={[
            {
              key: "two_way",
              label: "Two-way calls",
              value: reached,
              tone: "main",
            },
            {
              key: "voicemail",
              label: "Voicemails",
              value: voicemail,
              tone: "lime",
            },
          ]}
        />
      )}
      <div style={{ marginTop: "auto", paddingTop: 20 }}>
        <Figures plain wide>
          <Figure
            label="Call success rate"
            value={`${Math.round(success * 100)}%`}
          />
          <Figure
            label="Two-way : voicemail"
            value={`${reached} : ${voicemail}`}
          />
          <Figure label="Two-way calls / day" value={perDay(reached)} />
          <Figure label="Voicemails / day" value={perDay(voicemail)} />
          <Figure
            label="Avg days between calls"
            value={reached > 0 ? (periodDays / reached).toFixed(1) : "—"}
          />
        </Figures>
      </div>
    </Panel>
  );
}
