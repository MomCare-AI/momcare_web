"use client";

import { useState } from "react";

import { AxisBars, RankBars } from "@/shared/ui/charts";

import type { ActivityEvent } from "../types";
import { overTime, partial, ranked } from "../ui/chartData";
import { Figures, NoChart, Panel, Row, Segments } from "../ui/parts";
import { actorOf } from "./ActivityRow";
import lines from "../ui/lines.module.css";
import { num } from "./format";

/** The listed actions: when they happened, what they were about, who did them. */
export function ActivityCharts({
  rows,
  total,
}: {
  rows: ActivityEvent[];
  total: number;
}) {
  const [view, setView] = useState<"what" | "who">("what");
  const { unit, bars } = overTime(
    rows,
    (e) => e.created_at,
    () => "all",
    ["all"]
  );
  const people = new Set(rows.map(actorOf)).size;
  const things = new Set(rows.map((e) => e.target_type)).size;
  const touched = ranked(
    rows.filter((e) => e.organization_name),
    (e) => e.organization_name,
    4
  );

  return (
    <Row>
      <Panel title="Actions over time" sub={partial(rows.length, total)}>
        <div className="mc-chart-split">
          <Figures
            items={[
              { label: total === 1 ? "action" : "actions", value: num(total) },
              {
                label: people === 1 ? "person or system" : "people and systems",
                value: num(people),
              },
              {
                label: things === 1 ? "kind of record" : "kinds of record",
                value: num(things),
              },
            ]}
          />
          <AxisBars
            label={`Actions each ${unit}`}
            yLabel={`Actions each ${unit}`}
            height={196}
            series={[{ key: "all", label: "Actions", tone: "main" }]}
            bars={bars}
          />
        </div>
      </Panel>
      <Panel
        title="Most common"
        tools={
          <Segments
            label="Ranked by"
            options={[
              { value: "what", label: "What" },
              { value: "who", label: "Who" },
            ]}
            value={view}
            onChange={setView}
          />
        }
      >
        <RankBars
          key={view}
          items={ranked(
            rows,
            view === "what" ? (e) => e.target_type_display : actorOf,
            5
          )}
        />
        <h3 className={lines.subhead}>Hospitals acted on</h3>
        {touched.length === 0 ? (
          <NoChart>None of these actions was about a hospital.</NoChart>
        ) : (
          <RankBars items={touched} />
        )}
      </Panel>
    </Row>
  );
}
