"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, FlaskConical, X } from "lucide-react";

import { DAY_RANGES, dayBars, within } from "@/features/daily-work/days";
import {
  Figures,
  Foot,
  Panel,
  Queue,
  Split,
  Toggle,
} from "@/features/daily-work/parts";
import { ago, hoursSince, lasted, stamp } from "@/features/daily-work/when";
import { Pager } from "@/features/platform-admin/components/Pager";
import { Face } from "@/shared/faces/Face";
import { AxisBars, ShareRows } from "@/shared/ui/charts";
import { EmptyState } from "@/shared/ui/EmptyState";
import { PageHeader } from "@/shared/ui/PageHeader";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { Switch } from "@/shared/ui/Switch";

import {
  readShare,
  readState,
  sourceShare,
  statusShare,
  waitBars,
  waitKey,
} from "../charts";
import { useLabReviews } from "../hooks";
import type { LabReviewRow, ReviewStatus } from "../types";
import {
  isReading,
  readingState,
  SOURCE_LABEL,
  STATUS_BADGE,
  STATUS_LABEL,
} from "../words";
import s from "./labs.module.css";

const TABS: { value: ReviewStatus | ""; label: string }[] = [
  { value: "pending", label: "Waiting" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
  { value: "", label: "All" },
];

const SOURCES = [
  { key: "patient_app", label: "From her app", tone: "main" as const },
  { key: "staff", label: "Uploaded by staff", tone: "soft" as const },
];

/** One report. On her own record (`hers`) her face is already at the top of the page. */
export function ReviewRow({ r, hers }: { r: LabReviewRow; hers?: boolean }) {
  return (
    <Link href={`/dashboard/labs/${r.id}`} className={s.row}>
      {hers ? (
        <span className="mc-dot" data-tone="soft" aria-hidden>
          <FlaskConical size={19} strokeWidth={1.9} />
        </span>
      ) : (
        <Face id={r.patient.id} size={46} />
      )}
      <div className={s.main}>
        <div className={s.name}>
          {r.patient.full_name}
          {r.patient.mrn ? ` · MRN ${r.patient.mrn}` : ""}
        </div>
        <div className={s.meta}>
          {[
            r.source === "patient_app"
              ? SOURCE_LABEL.patient_app
              : `${SOURCE_LABEL.staff}${r.uploaded_by ? ` by ${r.uploaded_by.name}` : ""}`,
            r.status === "pending" ? readingState(r.extraction_status) : null,
            r.status === "rejected" && r.reject_reason
              ? `${r.auto_check ? "Sent back automatically" : "Reason"}: ${r.reject_reason}`
              : null,
            r.status !== "pending" && r.reviewed_by
              ? `by ${r.reviewed_by.name}`
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
      </div>
      <time className={s.when} dateTime={r.created_at}>
        <b>{ago(r.created_at)}</b>
        {stamp(r.created_at)}
      </time>
      <span className={`mc-badge ${STATUS_BADGE[r.status]}`}>
        {isReading(r.extraction_status) && r.status === "pending"
          ? "Being read"
          : STATUS_LABEL[r.status]}
      </span>
      <span className={s.go} aria-hidden>
        <ArrowUpRight size={18} strokeWidth={1.9} />
      </span>
    </Link>
  );
}

/** The report to take next: the one that has waited longest. */
function Longest({ rows }: { rows: LabReviewRow[] }) {
  const oldest = rows.reduce((a, b) => (a.created_at < b.created_at ? a : b));
  return (
    <div className={s.next}>
      <Face id={oldest.patient.id} size={46} />
      <div className="mc-who-text">
        <span className={s.name}>{oldest.patient.full_name}</span>
        <span className="mc-who-sub">
          Has waited longest: {lasted(oldest.created_at)}
        </span>
      </div>
      <Link
        href={`/dashboard/labs/${oldest.id}`}
        className="mc-btn mc-btn-sm"
        aria-label={`Check the report that has waited longest, ${oldest.patient.full_name}`}
      >
        Check now
      </Link>
    </div>
  );
}

/** After the longest-waiting one (which has its own card), the next two. */
const nextInLine = (rows: LabReviewRow[]) =>
  [...rows]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .slice(1, 3);

/** The two decided most recently. */
const latestDecisions = (rows: LabReviewRow[]) =>
  rows
    .filter((r) => r.status !== "pending" && r.reviewed_at)
    .sort((a, b) => b.reviewed_at!.localeCompare(a.reviewed_at!))
    .slice(0, 2);

interface Pick {
  bar: string | null;
  slice: string | null;
}
const NOTHING: Pick = { bar: null, slice: null };

/** Every lab report the hospital has received, waiting ones first by default. */
export function LabQueue() {
  const [status, setStatus] = useState<ReviewStatus | "">("pending");
  const [mine, setMine] = useState(false);
  const [page, setPage] = useState(1);
  const [range, setRange] = useState("30");
  const [pick, setPick] = useState<Pick>(NOTHING);
  const { data, isPending, isError, error } = useLabReviews({
    status,
    mine,
    patient: "",
    page,
  });

  const waiting = status === "pending";
  const rows = data?.results ?? [];
  const days = Number(range);
  // What the second card splits the reports by, in the same words as its rows.
  const sliceOf = (r: LabReviewRow): string =>
    waiting ? readState(r) : status === "" ? r.status : r.source;
  const inSlice = pick.slice
    ? rows.filter((r) => sliceOf(r) === pick.slice)
    : rows;
  const counted = waiting
    ? inSlice
    : within(inSlice, days, (r) => r.created_at);
  const shown =
    waiting && pick.bar
      ? inSlice.filter((r) => waitKey(r) === pick.bar)
      : inSlice;
  const decided = rows
    .filter((r) => r.reviewed_at)
    .map((r) => hoursSince(r.created_at, Date.parse(r.reviewed_at!)));
  const overADay = counted.filter((r) => hoursSince(r.created_at) >= 24).length;
  const partial =
    data && data.count > rows.length
      ? `This page: ${rows.length} of ${data.count}`
      : undefined;
  const change = (next: () => void) => {
    next();
    setPage(1);
    setPick(NOTHING);
  };

  return (
    <>
      <PageHeader
        title="Lab reports"
        description="Nothing reaches her record until a clinician has checked the values against the photo."
      />

      {rows.length > 0 && (
        <Split>
          <Panel
            title={
              waiting
                ? "How long reports have waited"
                : "Reports received by day"
            }
            note={partial}
            aside={
              waiting ? undefined : (
                <Switch
                  label="Time range"
                  options={DAY_RANGES}
                  value={range}
                  onChange={setRange}
                />
              )
            }
          >
            <Figures
              items={
                waiting
                  ? [
                      { label: "Waiting", value: counted.length },
                      {
                        label: "Over a day",
                        value: overADay,
                        tone: overADay > 0 ? "medium" : undefined,
                      },
                      {
                        label: "Ready to check",
                        value: counted.filter((r) => readState(r) === "read")
                          .length,
                      },
                    ]
                  : [
                      { label: `In ${range} days`, value: counted.length },
                      {
                        label: "From her app",
                        value: counted.filter((r) => r.source === "patient_app")
                          .length,
                      },
                      {
                        label: "Uploaded by staff",
                        value: counted.filter((r) => r.source === "staff")
                          .length,
                      },
                    ]
              }
            />
            <AxisBars
              key={`${status}${range}`}
              label={
                waiting
                  ? "Waiting reports by how long they have waited"
                  : `Reports received per day, last ${range} days`
              }
              yLabel="Reports"
              xLabel={waiting ? "Time since it arrived" : undefined}
              height={226}
              bars={
                waiting
                  ? waitBars(inSlice)
                  : dayBars(counted, {
                      days,
                      at: (r) => r.created_at,
                      keys: SOURCES.map((x) => x.key),
                      keyOf: (r) => r.source,
                      title: "Reports",
                    })
              }
              series={SOURCES}
              picked={waiting ? pick.bar : undefined}
              onPick={
                waiting
                  ? (bar) =>
                      setPick((p) => ({
                        ...p,
                        bar: p.bar === bar ? null : bar,
                      }))
                  : undefined
              }
            />
          </Panel>
          <Panel
            title={
              waiting
                ? "Automatic reading"
                : status === ""
                  ? "By status"
                  : "Where they came from"
            }
            note={partial}
          >
            <ShareRows
              label={
                waiting
                  ? "Waiting reports by automatic reading"
                  : status === ""
                    ? "Reports by status"
                    : "Reports by source"
              }
              slices={
                waiting
                  ? readShare(rows)
                  : status === ""
                    ? statusShare(rows)
                    : sourceShare(rows)
              }
              picked={pick.slice}
              onPick={(slice) =>
                setPick((p) => ({
                  ...p,
                  slice: p.slice === slice ? null : slice,
                }))
              }
            />
            <Queue
              title={waiting ? "Next in line" : "Latest decisions"}
              empty={
                waiting
                  ? "Nobody else is waiting."
                  : "None of these has been decided yet."
              }
              items={(waiting ? nextInLine(rows) : latestDecisions(rows)).map(
                (r) => ({
                  key: r.id,
                  face: <Face id={r.patient.id} size={38} />,
                  name: r.patient.full_name,
                  detail: waiting
                    ? `Sent ${stamp(r.created_at)} · ${readingState(r.extraction_status)}`
                    : `${STATUS_LABEL[r.status]}${r.reviewed_by ? ` by ${r.reviewed_by.name}` : ""}`,
                  time: ago(waiting ? r.created_at : r.reviewed_at!),
                  href: `/dashboard/labs/${r.id}`,
                  openLabel: `Open the report of ${r.patient.full_name}`,
                })
              )}
            />
            <Foot>
              {waiting ? (
                <Longest rows={rows} />
              ) : (
                <Figures
                  items={[
                    {
                      label: "Decided within a day",
                      value: decided.filter((h) => h < 24).length,
                    },
                    {
                      label: "Took longer",
                      value: decided.filter((h) => h >= 24).length,
                    },
                  ]}
                />
              )}
            </Foot>
          </Panel>
        </Split>
      )}

      <Panel
        flush
        title="Reports"
        count={data?.count}
        aside={
          <>
            {(pick.bar || pick.slice) && (
              <button
                type="button"
                className="mc-picked"
                onClick={() => setPick(NOTHING)}
              >
                Showing {shown.length} of {rows.length}
                <X size={16} strokeWidth={1.9} aria-hidden />
                <span className="sr-only">Show every report</span>
              </button>
            )}
            <Toggle
              label="Only patients I look after"
              checked={mine}
              onChange={(checked) => change(() => setMine(checked))}
            />
            <Switch
              label="Report status"
              options={TABS}
              value={status}
              onChange={(next) => change(() => setStatus(next))}
            />
          </>
        }
      >
        {isPending ? (
          <RowSkeleton count={4} variant="plain" />
        ) : isError ? (
          <EmptyState
            title="Could not load the lab reports"
            text={error?.message ?? "Try again in a moment."}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<FlaskConical size={22} strokeWidth={1.9} aria-hidden />}
            title={waiting ? "Nothing is waiting" : "No reports here"}
            text={
              waiting
                ? "Every report that has arrived has been decided."
                : "No lab report matches this view."
            }
          />
        ) : (
          shown.map((r) => <ReviewRow key={r.id} r={r} />)
        )}
        {data && data.total_pages > 1 && (
          <div className={s.pages}>
            <Pager
              page={data.page}
              totalPages={data.total_pages}
              count={data.count}
              onPage={(next) => {
                setPage(next);
                setPick(NOTHING);
              }}
            />
          </div>
        )}
      </Panel>
    </>
  );
}
