"use client";

import { useState } from "react";
import { ClipboardList, SearchX, Watch } from "lucide-react";

import {
  useAllocateBand,
  useDecideApplication,
  useNgoApplications,
} from "@/features/ngo/hooks/useNgoBands";
import type { NgoBandApplication } from "@/features/ngo/types";
import {
  Card,
  Choices,
  Empty,
  EmptyRow,
  Figures,
  Person,
  TableCard,
  When,
  useSteps,
} from "@/features/ngo/components/blocks";
import { TableRowsSkeleton } from "@/features/ngo/components/NgoSkeletons";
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
  btnSmall,
  btnSmallDangerSolid,
  btnSmallPrimary,
  field,
  label,
  type PillTone,
} from "@/features/ngo/components/ui";
import { Loader } from "@/shared/ui/Loader";
import { AxisBars, ShareRows, type ChartTone } from "@/shared/ui/charts";

/** Where a request stands: what has to happen next, not only yes or no. */
type Stage = "pending" | "waiting" | "given" | "rejected";

const STAGES: { value: Stage; label: string; tone: ChartTone }[] = [
  { value: "pending", label: "To answer", tone: "lime" },
  { value: "waiting", label: "Waiting for a band", tone: "medium" },
  { value: "given", label: "Band given", tone: "main" },
  { value: "rejected", label: "Rejected", tone: "none" },
];

function stageOf(a: NgoBandApplication): Stage {
  if (a.status !== "approved") return a.status;
  return a.allocatedBandSerial ? "given" : "waiting";
}

const STATUS: Record<
  NgoBandApplication["status"],
  { label: string; tone: PillTone }
> = {
  pending: { label: "Pending", tone: "amber" },
  approved: { label: "Approved", tone: "green" },
  rejected: { label: "Rejected", tone: "red" },
};

export default function NgoApplicationsPage() {
  const { data, isLoading, error } = useNgoApplications();
  const decide = useDecideApplication();
  const allocate = useAllocateBand();
  const busy = decide.isPending || allocate.isPending;
  const [stage, setStage] = useState<Stage | "all">("all");
  // The application being rejected, and the reason typed so far.
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const closeReject = () => {
    setRejecting(null);
    setReason("");
  };

  const countIn = (s: Stage) => data?.filter((a) => stageOf(a) === s).length;
  const rows = data?.filter((a) => stage === "all" || stageOf(a) === stage);
  const steps = useSteps(rows);

  return (
    <div className="ngo-stack">
      <PageHeader
        title="Band applications"
        subtitle="Requests for a band from mothers and partner hospitals."
      />
      <ErrorNote error={error ?? allocate.error ?? decide.error} />

      {!error && (
        <div className="ngo-split">
          <OverTime items={data} />
          <Card title="Where they stand" note="Choose one to see only those">
            {!data ? (
              <Loader kind="report" size="sm" label="Loading" />
            ) : data.length === 0 ? (
              <Empty icon={ClipboardList} title="Nothing to count yet" />
            ) : (
              <>
                <p className="ngo-lead">
                  <b>{countIn("pending") ?? 0}</b> still to answer,{" "}
                  <b>{countIn("waiting") ?? 0}</b> waiting for a band
                </p>
                <ShareRows
                  label="Applications by where they stand"
                  picked={stage === "all" ? null : stage}
                  onPick={(key) =>
                    setStage(stage === key ? "all" : (key as Stage))
                  }
                  slices={STAGES.map((s) => ({
                    key: s.value,
                    label: s.label,
                    tone: s.tone,
                    value: countIn(s.value) ?? 0,
                  }))}
                />
              </>
            )}
          </Card>
        </div>
      )}

      {!error && (
        <TableCard
          title="Applications"
          count={rows?.length}
          more={steps.more}
          tools={
            <Choices
              label="Show applications"
              value={stage}
              onChange={setStage}
              options={[
                { value: "all", label: "All", count: data?.length },
                ...STAGES.map((s) => ({
                  value: s.value,
                  label: s.label,
                  count: countIn(s.value),
                })),
              ]}
            />
          }
        >
          <thead>
            <tr>
              <th>Applicant</th>
              <th>Area</th>
              <th>Source</th>
              <th>Requested</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && <TableRowsSkeleton cols={6} />}
            {rows?.length === 0 &&
              (stage === "all" ? (
                <EmptyRow
                  cols={6}
                  icon={ClipboardList}
                  title="No applications yet"
                  text="A mother asks for a band in her app, or a hospital asks for her. Both appear here."
                />
              ) : (
                <EmptyRow
                  cols={6}
                  icon={SearchX}
                  title="None at this step"
                  text="Choose another step to see the rest."
                />
              ))}
            {steps.rows?.map((a) => (
              <tr key={a.id}>
                <td>
                  <Person
                    id={a.id}
                    name={a.applicantName}
                    withheld={a.applicantName.startsWith("Name withheld")}
                  />
                </td>
                <td>{a.area}</td>
                <td>
                  {a.source === "mother_app" ? "Mother's app" : "Hospital"}
                </td>
                <td>
                  <When iso={a.requestedAt} />
                </td>
                <td>
                  <Pill tone={STATUS[a.status].tone}>
                    {STATUS[a.status].label}
                  </Pill>
                </td>
                <td>
                  {a.status === "pending" && rejecting !== a.id && (
                    <div className="ngo-actions">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          decide.mutate({ id: a.id, action: "approve" })
                        }
                        className={btnSmallPrimary}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setRejecting(a.id);
                          setReason("");
                        }}
                        className={btnSmall}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                  {a.status === "pending" && rejecting === a.id && (
                    <form
                      className="ngo-rowform"
                      onSubmit={(e) => {
                        e.preventDefault();
                        decide.mutate(
                          { id: a.id, action: "reject", note: reason.trim() },
                          { onSuccess: closeReject }
                        );
                      }}
                    >
                      <label className={label}>
                        Reason (the applicant sees this)
                        <input
                          maxLength={500}
                          value={reason}
                          autoFocus
                          onChange={(e) => setReason(e.target.value)}
                          className={field}
                        />
                      </label>
                      <div className="ngo-actions">
                        <button
                          type="submit"
                          disabled={busy || reason.trim().length === 0}
                          className={btnSmallDangerSolid}
                        >
                          Confirm reject
                        </button>
                        <button
                          type="button"
                          onClick={closeReject}
                          className={btnSmall}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                  {a.status === "approved" &&
                    (a.allocatedBandSerial ? (
                      <span className="ngo-inline">
                        <Watch size={16} strokeWidth={1.9} aria-hidden />
                        Band {a.allocatedBandSerial}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => allocate.mutate(a.id)}
                        className={btnSmallPrimary}
                      >
                        Allocate band
                      </button>
                    ))}
                </td>
              </tr>
            ))}
          </tbody>
        </TableCard>
      )}
    </div>
  );
}

/** How many asked, and who sent them, over a chosen stretch of time. */
function OverTime({ items }: { items: NgoBandApplication[] | undefined }) {
  const [range, setRange] = useState<Range>("12w");
  const from = rangeStart(range);
  const inside = items?.filter(
    (a) => new Date(a.requestedAt).getTime() >= from
  );
  const by = (source: NgoBandApplication["source"]) =>
    inside?.filter((a) => a.source === source).length ?? 0;
  return (
    <Card
      title="Requests over time"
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
      {!inside ? (
        <Loader kind="report" size="sm" label="Loading" />
      ) : inside.length === 0 ? (
        <Empty
          icon={ClipboardList}
          title="No requests in this time"
          text="Choose a longer time to look further back."
        />
      ) : (
        <div className="ngo-plot">
          <Figures
            items={[
              { label: "received", value: inside.length },
              { label: "from a mother's app", value: by("mother_app") },
              { label: "from a hospital", value: by("hospital") },
            ]}
          />
          <AxisBars
            label="Applications received over time"
            yLabel="Applications"
            xLabel={RANGE_AXIS[range]}
            height={214}
            bars={barsOverTime(
              inside,
              range,
              ["mother_app", "hospital"] as const,
              (a) => a.requestedAt,
              (a) => a.source
            )}
            series={[
              { key: "mother_app", label: "Mother's app", tone: "main" },
              { key: "hospital", label: "Hospital", tone: "lime" },
            ]}
          />
        </div>
      )}
    </Card>
  );
}
