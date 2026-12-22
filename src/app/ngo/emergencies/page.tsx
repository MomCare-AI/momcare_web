"use client";

import { useState } from "react";
import {
  Ambulance,
  ChevronRight,
  Hospital,
  ShieldCheck,
  Siren,
} from "lucide-react";

import { CaseProgress } from "@/features/ngo/emergencies/caseSteps";
import { EmergencyDrawer } from "@/features/ngo/emergencies/components/EmergencyDrawer";
import { useCases, useIncomingCount } from "@/features/ngo/emergencies/hooks";
import type { CaseView, NgoCase } from "@/features/ngo/emergencies/types";
import {
  Card,
  Choices,
  Dot,
  Empty,
  Figures,
} from "@/features/ngo/components/blocks";
import {
  RANGES,
  RANGE_AXIS,
  barsOverTime,
  rangeStart,
  type Range,
} from "@/features/ngo/components/overTime";
import {
  ErrorNote,
  PageHeader,
  Pill,
  Tabs,
} from "@/features/ngo/components/ui";
import { ago } from "@/features/ngo/components/when";
import { HubAside } from "@/shared/ui/HubAside";
import { Loader } from "@/shared/ui/Loader";
import { AxisBars } from "@/shared/ui/charts";

export default function NgoEmergenciesPage() {
  const [view, setView] = useState<CaseView>("incoming");
  const [openOnly, setOpenOnly] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const cases = useCases(view, openOnly);
  // The shell already asks for this number; it is shown on the tab as well.
  const waiting = useIncomingCount().data;

  return (
    <div className="ngo-stack">
      <PageHeader
        title="Emergencies"
        subtitle="Requests in your service areas. The first NGO to accept takes the case."
      />
      <Tabs
        tabs={[
          {
            id: "incoming",
            label: "Waiting for an answer",
            count: waiting || undefined,
          },
          { id: "mine", label: "Our cases" },
        ]}
        active={view}
        onChange={setView}
      >
        {view === "mine" && (
          <HubAside>
            <label className="ngo-check">
              <input
                type="checkbox"
                className="ngo-switch"
                checked={openOnly}
                onChange={(e) => setOpenOnly(e.target.checked)}
              />
              Open cases only
            </label>
          </HubAside>
        )}

        <ErrorNote error={cases.error} />

        {cases.isLoading && (
          <div className="ngo-waiting">
            <Loader kind="pulse" label="Looking for requests" />
          </div>
        )}
        {cases.data?.length === 0 && (
          <Card>
            {view === "incoming" ? (
              <Empty
                icon={ShieldCheck}
                tone="lime"
                title="No requests are waiting."
                text="A mother's SOS or a hospital's request in your area shows here at once."
              />
            ) : (
              <Empty
                icon={Siren}
                title="No cases to show."
                text={
                  openOnly
                    ? "Turn off “Open cases only” to see the ones that are finished."
                    : "A request you accept becomes your case."
                }
              />
            )}
          </Card>
        )}
        {!!cases.data?.length && (
          <ul className="ngo-cases">
            {cases.data.map((c) => (
              <CaseCard key={c.id} c={c} onOpen={() => setSelected(c.id)} />
            ))}
          </ul>
        )}

        {view === "mine" && !openOnly && !!cases.data?.length && (
          <OverTime cases={cases.data} />
        )}
        {!cases.error && (
          <p className="ngo-hint">This list refreshes every 15 seconds.</p>
        )}
      </Tabs>

      {selected && (
        <EmergencyDrawer
          key={selected}
          id={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

function CaseCard({ c, onOpen }: { c: NgoCase; onOpen: () => void }) {
  const critical = c.severity === "critical";
  return (
    <li
      className="ngo-case"
      onClick={onOpen}
      data-critical={critical || undefined}
    >
      <div className="ngo-case-head">
        <Dot icon={Siren} tone={critical ? "high" : "medium"} size={22} />
        <div className="ngo-item-main">
          <h2 className="ngo-card-title">
            <button
              type="button"
              className="ngo-namebtn"
              onClick={(e) => {
                e.stopPropagation();
                onOpen();
              }}
            >
              {c.area.label ?? "Area not given"}
            </button>
          </h2>
          <p className="ngo-card-note">
            {c.timings.requested_at
              ? `Asked ${ago(c.timings.requested_at)}`
              : "Time not given"}
          </p>
        </div>
        <Pill tone={critical ? "red" : "amber"}>{c.severity_label}</Pill>
      </div>
      <CaseProgress status={c.status} />
      <div className="ngo-case-foot">
        <span>
          <b>{c.status_label}</b>
        </span>
        <span>
          <Hospital size={16} strokeWidth={1.9} aria-hidden />
          {c.destination_hospital?.name ?? "No hospital chosen yet"}
        </span>
        {c.ambulance && (
          <span>
            <Ambulance size={16} strokeWidth={1.9} aria-hidden />
            {c.ambulance.registration_number}
          </span>
        )}
        <ChevronRight size={18} strokeWidth={1.9} aria-hidden />
      </div>
    </li>
  );
}

/** Every case this NGO took, by when it was asked for. */
function OverTime({ cases }: { cases: NgoCase[] }) {
  const [range, setRange] = useState<Range>("12w");
  const dated = cases.filter(
    (c) =>
      c.timings.requested_at &&
      new Date(c.timings.requested_at).getTime() >= rangeStart(range)
  );
  const count = (test: (c: NgoCase) => boolean) => dated.filter(test).length;
  return (
    <Card
      title="Our cases over time"
      tools={
        <Choices
          size="sm"
          label="Time range"
          value={range}
          onChange={setRange}
          options={RANGES}
        />
      }
    >
      {dated.length === 0 ? (
        <Empty
          icon={Siren}
          title="No cases in this time"
          text="Choose a longer time to look further back."
        />
      ) : (
        <div className="ngo-plot">
          <Figures
            items={[
              { label: "cases taken", value: dated.length },
              {
                label: "were critical",
                value: count((c) => c.severity === "critical"),
              },
              {
                label: "cancelled",
                value: count((c) => c.status === "cancelled"),
              },
            ]}
          />
          <AxisBars
            label="Our cases over time"
            yLabel="Cases"
            xLabel={RANGE_AXIS[range]}
            height={214}
            bars={barsOverTime(
              dated,
              range,
              ["critical", "urgent"] as const,
              (c) => c.timings.requested_at!,
              (c) => c.severity
            )}
            series={[
              { key: "critical", label: "Critical", tone: "high" },
              { key: "urgent", label: "Urgent", tone: "medium" },
            ]}
          />
        </div>
      )}
    </Card>
  );
}
