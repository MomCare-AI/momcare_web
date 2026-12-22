"use client";

import { Fragment, useState } from "react";
import { Home, ShieldCheck, TriangleAlert } from "lucide-react";

import { useNgoMembers } from "../../account/hooks";
import {
  Card,
  Choices,
  Empty,
  EmptyRow,
  Facts,
  Figures,
  Item,
  Person,
  TableCard,
  When,
  useSteps,
} from "../../components/blocks";
import { ListSkeleton, TableRowsSkeleton } from "../../components/NgoSkeletons";
import {
  RANGES,
  RANGE_AXIS,
  barsOverTime,
  rangeStart,
  type Range,
} from "../../components/overTime";
import { ErrorNote, Pill, btnSmall, field, label } from "../../components/ui";
import { ago } from "../../components/when";
import { memberName } from "../constants";
import { useChecklists, useCommunityMembers, useHomeVisits } from "../hooks";
import { findingOf } from "../numbers";
import type { Checklist, HomeVisit, VisitFilters } from "../types";
import { Face } from "@/shared/faces/Face";
import { Loader } from "@/shared/ui/Loader";
import { SelectField } from "@/shared/ui/SelectField";
import { AxisBars } from "@/shared/ui/charts";

const BLANK: VisitFilters = {
  from: "",
  to: "",
  worker: "",
  dangerSigns: false,
  farFromHome: false,
};

function answerText(v: unknown): string {
  if (v === true) return "Yes";
  if (v === false) return "No";
  return String(v);
}

function VisitDetail({
  visit,
  checklist,
}: {
  visit: HomeVisit;
  checklist: Checklist | undefined;
}) {
  const labels = new Map(checklist?.items.map((i) => [i.code, i.label]));
  const answers = Object.entries(visit.answers);
  return (
    <div className="mc-dtable-detail-inner ngo-visit">
      {visit.danger_signs.length > 0 && (
        <div className="ngo-box ngo-warn">
          <p className="ngo-h3">Danger signs found</p>
          <ul>
            {visit.danger_signs.map((s) => (
              <li key={s.code}>
                {s.label} ({s.severity})
              </li>
            ))}
          </ul>
          <p>{visit.advice.en}</p>
        </div>
      )}
      <p className="ngo-text">
        Check-in:{" "}
        {visit.checkin.method === "none"
          ? "none recorded"
          : `${visit.checkin.method}${
              visit.checkin.distance_from_home_m !== null
                ? `, ${visit.checkin.distance_from_home_m} m from her home`
                : ""
            }`}
        {visit.checkin.far_from_home && " (far from her home)"}
      </p>
      {answers.length > 0 && (
        <Facts
          items={answers.map(([code, value]) => ({
            label: labels.get(code) ?? code,
            value: answerText(value),
          }))}
        />
      )}
      {visit.screenings.map((s) => (
        <div key={s.id} className="ngo-box ngo-visit-screening">
          <p className="ngo-h3">
            Screening
            {s.level ? ` · ${s.level}` : ""}
          </p>
          <p className="ngo-text">
            {Object.entries(s.values)
              .filter(([, n]) => n !== null)
              .map(([k, n]) => `${k.replace(/_/g, " ")} ${n}`)
              .join(" · ") || "No values"}
          </p>
          {s.suggested_referral && (
            <p className="ngo-text">{s.suggested_referral.text}</p>
          )}
          <p className="ngo-hint">
            Measured by your team. It is not a diagnosis; measure again at a
            hospital.
          </p>
        </div>
      ))}
      {visit.notes && <p className="ngo-text">Notes: {visit.notes}</p>}
      {visit.referral_ids.length > 0 && (
        <p className="ngo-text">
          {visit.referral_ids.length} referral
          {visit.referral_ids.length === 1 ? "" : "s"} sent from this visit.
        </p>
      )}
    </div>
  );
}

export function VisitsTab() {
  const [draft, setDraft] = useState(BLANK);
  const [applied, setApplied] = useState(BLANK);
  const [open, setOpen] = useState<string | null>(null);
  const visits = useHomeVisits(applied);
  const members = useCommunityMembers({ search: "", status: "", worker: "" });
  const checklists = useChecklists();
  const team = useNgoMembers();
  const nameOf = new Map(members.data?.map((m) => [m.id, memberName(m)]));
  const checklistOf = new Map(checklists.data?.map((c) => [c.id, c]));
  const steps = useSteps(visits.data);
  const who = (v: HomeVisit) =>
    v.deidentified ? "Details removed" : (nameOf.get(v.member_id) ?? "Unknown");

  return (
    <>
      <form
        className="ngo-card ngo-filterbar"
        onSubmit={(e) => {
          e.preventDefault();
          setApplied(draft);
        }}
      >
        <label className={label}>
          From
          <input
            type="date"
            value={draft.from}
            onChange={(e) => setDraft({ ...draft, from: e.target.value })}
            className={field}
          />
        </label>
        <label className={label}>
          To
          <input
            type="date"
            value={draft.to}
            onChange={(e) => setDraft({ ...draft, to: e.target.value })}
            className={field}
          />
        </label>
        <label className={label}>
          Visited by
          <SelectField
            value={draft.worker}
            onChange={(e) => setDraft({ ...draft, worker: e.target.value })}
            className={field}
          >
            <option value="">Anyone</option>
            {team.data?.map((t) => (
              <option key={t.id} value={t.id}>
                {`${t.first_name} ${t.last_name}`.trim() || t.email}
              </option>
            ))}
          </SelectField>
        </label>
        <label className="ngo-check">
          <input
            type="checkbox"
            checked={draft.dangerSigns}
            onChange={(e) =>
              setDraft({ ...draft, dangerSigns: e.target.checked })
            }
          />
          With a danger sign
        </label>
        <label className="ngo-check">
          <input
            type="checkbox"
            checked={draft.farFromHome}
            onChange={(e) =>
              setDraft({ ...draft, farFromHome: e.target.checked })
            }
          />
          Checked in far from her home
        </label>
        <button type="submit" className="mc-btn">
          Apply
        </button>
      </form>

      <ErrorNote error={visits.error} />

      {!visits.error && visits.data?.length !== 0 && (
        <div className="ngo-split">
          <OverTime visits={visits.data} />
          <Found visits={visits.data} nameOf={who} onOpen={setOpen} />
        </div>
      )}

      <TableCard
        title="Home visits"
        count={visits.data?.length}
        more={steps.more}
        tools={
          <span className="ngo-hint">
            A recorded visit cannot be changed afterwards.
          </span>
        }
      >
        <thead>
          <tr>
            <th>Woman</th>
            <th>When</th>
            <th>Visited by</th>
            <th>Checklist</th>
            <th>Findings</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {visits.isLoading && <TableRowsSkeleton cols={6} />}
          {visits.data?.length === 0 && (
            <EmptyRow
              cols={6}
              icon={Home}
              title="No visits match."
              text="Your field workers record visits in the field app."
            />
          )}
          {steps.rows?.map((v) => (
            <Fragment key={v.id}>
              <tr>
                <td>
                  <Person
                    id={v.member_id}
                    name={who(v)}
                    withheld={v.deidentified}
                  />
                </td>
                <td>
                  <When iso={v.visited_at} />
                </td>
                <td>{v.worker.name}</td>
                <td>
                  {v.checklist
                    ? `${v.checklist.name} v${v.checklist.version}`
                    : "None"}
                </td>
                <td>
                  <div className="ngo-badges ngo-flush">
                    {v.danger_signs.length > 0 && (
                      <Pill
                        tone={
                          v.danger_severity === "emergency" ? "red" : "amber"
                        }
                      >
                        {v.danger_signs.length} danger sign
                        {v.danger_signs.length === 1 ? "" : "s"}
                      </Pill>
                    )}
                    {v.checkin.far_from_home && (
                      <Pill tone="amber">Far from home</Pill>
                    )}
                    {v.danger_signs.length === 0 &&
                      !v.checkin.far_from_home && <span>None</span>}
                  </div>
                </td>
                <td>
                  <button
                    type="button"
                    className={btnSmall}
                    aria-expanded={open === v.id}
                    onClick={() => setOpen(open === v.id ? null : v.id)}
                  >
                    {open === v.id ? "Hide" : "Details"}
                  </button>
                </td>
              </tr>
              {open === v.id && (
                <tr className="mc-dtable-detail">
                  <td colSpan={6}>
                    <VisitDetail
                      visit={v}
                      checklist={
                        v.checklist
                          ? checklistOf.get(v.checklist.id)
                          : undefined
                      }
                    />
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </TableCard>
    </>
  );
}

const FINDINGS = ["none", "sign", "emergency"] as const;

/** Visits by day, week or month, coloured by what they found. */
function OverTime({ visits }: { visits: HomeVisit[] | undefined }) {
  const [range, setRange] = useState<Range>("30d");
  const from = rangeStart(range);
  const inside = visits?.filter(
    (v) => new Date(v.visited_at).getTime() >= from
  );
  return (
    <Card
      title="Visits over time"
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
          icon={Home}
          title="No visits in this time"
          text="Choose a longer time to look further back."
        />
      ) : (
        <div className="ngo-plot">
          <Figures
            items={[
              { label: "visits", value: inside.length },
              {
                label: "women visited",
                value: new Set(inside.map((v) => v.member_id)).size,
              },
              {
                label: "with a danger sign",
                value: inside.filter((v) => findingOf(v) !== "none").length,
              },
            ]}
          />
          <AxisBars
            label="Home visits over time"
            yLabel="Visits"
            xLabel={RANGE_AXIS[range]}
            height={232}
            bars={barsOverTime(
              inside,
              range,
              FINDINGS,
              (v) => v.visited_at,
              findingOf
            )}
            series={[
              { key: "none", label: "No danger sign", tone: "main" },
              { key: "sign", label: "Danger sign", tone: "medium" },
              { key: "emergency", label: "Emergency sign", tone: "high" },
            ]}
          />
        </div>
      )}
    </Card>
  );
}

/** The visits that found something, newest first. */
function Found({
  visits,
  nameOf,
  onOpen,
}: {
  visits: HomeVisit[] | undefined;
  nameOf: (v: HomeVisit) => string;
  onOpen: (id: string) => void;
}) {
  const found = visits
    ?.filter((v) => v.danger_signs.length > 0)
    .sort((a, b) => b.visited_at.localeCompare(a.visited_at));
  return (
    <Card title="Danger signs found" count={found?.length || undefined}>
      {!found ? (
        <ListSkeleton rows={4} />
      ) : found.length === 0 ? (
        <Empty
          icon={ShieldCheck}
          tone="lime"
          title="No danger sign in these visits"
          text="A sign a worker finds at home shows here with her name."
        />
      ) : (
        <ul className="ngo-list ngo-scroll">
          {found.map((v) => {
            const urgent = findingOf(v) === "emergency";
            return (
              <Item
                key={v.id}
                onClick={() => onOpen(v.id)}
                label={`See the visit to ${nameOf(v)}`}
                lead={
                  v.deidentified ? (
                    <span className="mc-dot" data-tone="medium">
                      <TriangleAlert size={18} strokeWidth={1.9} aria-hidden />
                    </span>
                  ) : (
                    <Face id={v.member_id} size={42} palette="ngo" />
                  )
                }
                title={nameOf(v)}
                sub={`${v.danger_signs.map((s) => s.label).join(", ")} · ${ago(v.visited_at)}`}
                end={
                  <Pill tone={urgent ? "red" : "amber"}>
                    {urgent ? "Emergency" : "Urgent"}
                  </Pill>
                }
              />
            );
          })}
        </ul>
      )}
    </Card>
  );
}
