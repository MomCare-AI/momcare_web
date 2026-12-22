"use client";

import { useState } from "react";

import { AxisBars, RankBars, ShareRows } from "@/shared/ui/charts";

import { num } from "../../components/format";
import { overTime, partial, ranked } from "../../ui/chartData";
import { Figures, Panel, Row, Segments } from "../../ui/parts";
import type { DeskTicket } from "../types";

/** Whose turn it is, in three steps. */
const turn = (t: DeskTicket) =>
  t.status === "waiting_on_customer"
    ? "them"
    : t.status === "resolved" || t.status === "closed"
      ? "ended"
      : "us";

/** The listed requests: when they came in, whose turn it is, what they are about. */
export function DeskCharts({
  rows,
  total,
}: {
  rows: DeskTicket[];
  total: number;
}) {
  const [view, setView] = useState<"priority" | "topic" | "from">("priority");
  const { unit, bars } = overTime(rows, (t) => t.created_at, turn, [
    "us",
    "them",
    "ended",
  ]);
  const count = (of: (t: DeskTicket) => boolean) => num(rows.filter(of).length);

  return (
    <Row>
      <Panel title="Requests opened" sub={partial(rows.length, total)}>
        <div className="mc-chart-split">
          <Figures
            items={[
              {
                label: total === 1 ? "request" : "requests",
                value: num(total),
              },
              { label: "need us now", value: count((t) => turn(t) === "us") },
              { label: "nobody has yet", value: count((t) => !t.assigned_to) },
            ]}
          />
          <AxisBars
            label={`Requests opened each ${unit}`}
            yLabel={`Requests each ${unit}`}
            height={196}
            series={[
              { key: "us", label: "Needs us", tone: "lime" },
              { key: "them", label: "Waiting on them", tone: "main" },
              { key: "ended", label: "Ended", tone: "soft" },
            ]}
            bars={bars}
          />
        </div>
      </Panel>
      <Panel
        title="What they are"
        tools={
          <Segments
            label="Requests split by"
            options={[
              { value: "priority", label: "Priority" },
              { value: "topic", label: "Topic" },
              { value: "from", label: "From" },
            ]}
            value={view}
            onChange={setView}
          />
        }
      >
        {view === "priority" ? (
          <ShareRows
            label="Requests by priority"
            slices={(
              [
                ["urgent", "Urgent", "high"],
                ["high", "High", "medium"],
                ["normal", "Normal", "main"],
                ["low", "Low", "none"],
              ] as const
            ).map(([key, label, tone]) => ({
              key,
              label,
              tone,
              value: rows.filter((t) => t.priority === key).length,
            }))}
          />
        ) : (
          <RankBars
            key={view}
            items={ranked(
              rows,
              (t) => (view === "topic" ? t.category_display : t.tenant.name),
              5
            )}
          />
        )}
      </Panel>
    </Row>
  );
}
