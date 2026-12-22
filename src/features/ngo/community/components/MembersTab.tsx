"use client";

import { useState } from "react";
import { CheckCheck, Search, Users } from "lucide-react";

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
  ErrorNote,
  Pill,
  btnPrimary,
  btnSmall,
  field,
} from "../../components/ui";
import { ago } from "../../components/when";
import { memberName } from "../constants";
import { useCommunityMembers } from "../hooks";
import {
  VISIT_EVERY,
  dueBars,
  monthWord,
  toVisit,
  visitedLately,
  workerBars,
} from "../numbers";
import type { CommunityMember, MemberFilters, MemberStatus } from "../types";
import { MemberDrawer } from "./MemberDrawer";
import { Face } from "@/shared/faces/Face";
import { Loader } from "@/shared/ui/Loader";
import { SelectField } from "@/shared/ui/SelectField";
import { AxisBars } from "@/shared/ui/charts";

const STATUS: Record<MemberStatus, { label: string; tone: "green" | "slate" }> =
  {
    active: { label: "Active", tone: "green" },
    withdrawn: { label: "Consent withdrawn", tone: "slate" },
    closed: { label: "Closed", tone: "slate" },
  };

const BLANK: MemberFilters = { search: "", status: "", worker: "" };

const areaOf = (m: CommunityMember) =>
  [m.area.village, m.area.admin2?.name].filter(Boolean).join(", ") ||
  m.area.admin1?.name ||
  "—";

export function MembersTab() {
  const [draft, setDraft] = useState(BLANK);
  const [applied, setApplied] = useState(BLANK);
  const [open, setOpen] = useState<string | null>(null);
  const list = useCommunityMembers(applied);
  const team = useNgoMembers();
  const steps = useSteps(list.data);

  return (
    <>
      <p className="ngo-text">
        Women your field workers registered in the field app, each with her own
        consent. Here you can edit, assign and record a consent change.
      </p>

      <ErrorNote error={list.error} />

      {!list.error && list.data?.length !== 0 && (
        <div className="ngo-split">
          <Register rows={list.data} />
          <ToVisit rows={list.data} onOpen={setOpen} />
        </div>
      )}

      <TableCard
        title="Women"
        count={list.data?.length}
        more={steps.more}
        tools={
          <form
            className="ngo-toolform"
            onSubmit={(e) => {
              e.preventDefault();
              setApplied(draft);
            }}
          >
            <input
              maxLength={100}
              value={draft.search}
              onChange={(e) => setDraft({ ...draft, search: e.target.value })}
              placeholder="Name, phone or village"
              aria-label="Search"
              className={field}
            />
            <div className="ngo-select">
              <SelectField
                aria-label="Status"
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value })}
                className={field}
              >
                <option value="">Any status</option>
                <option value="active">Active</option>
                <option value="withdrawn">Consent withdrawn</option>
                <option value="closed">Closed</option>
              </SelectField>
            </div>
            <div className="ngo-select">
              <SelectField
                aria-label="Looked after by"
                value={draft.worker}
                onChange={(e) => setDraft({ ...draft, worker: e.target.value })}
                className={field}
              >
                <option value="">Any worker</option>
                <option value="me">Me</option>
                <option value="unassigned">Nobody yet</option>
                {team.data
                  ?.filter((t) => t.is_active)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {`${t.first_name} ${t.last_name}`.trim() || t.email}
                    </option>
                  ))}
              </SelectField>
            </div>
            <button type="submit" className={btnPrimary}>
              <Search size={16} strokeWidth={1.9} aria-hidden />
              Search
            </button>
          </form>
        }
      >
        <thead>
          <tr>
            <th>Name</th>
            <th>Area</th>
            <th>Baby due</th>
            <th>Looked after by</th>
            <th>Last visit</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {list.isLoading && <TableRowsSkeleton cols={7} />}
          {list.data?.length === 0 && (
            <EmptyRow
              cols={7}
              icon={Users}
              title="No one matches."
              text="Women appear here once a field worker registers them in the field app."
            />
          )}
          {steps.rows?.map((m) => (
            <tr key={m.id}>
              <td>
                <Person
                  id={m.id}
                  name={memberName(m)}
                  sub={m.age_years ? `${m.age_years} years` : undefined}
                  withheld={m.deidentified}
                />
              </td>
              <td>{areaOf(m)}</td>
              <td>
                {m.expected_delivery_month
                  ? monthWord(m.expected_delivery_month)
                  : "—"}
              </td>
              <td>
                {m.assigned_worker ? (
                  <span className="ngo-inline">
                    <Face
                      id={m.assigned_worker.id}
                      kind="staff"
                      size={28}
                      palette="ngo"
                    />
                    {m.assigned_worker.name}
                  </span>
                ) : (
                  "Nobody yet"
                )}
              </td>
              <td>
                {m.last_visit_at ? <When iso={m.last_visit_at} /> : "Never"}
              </td>
              <td>
                <Pill tone={STATUS[m.status].tone}>
                  {STATUS[m.status].label}
                </Pill>
              </td>
              <td>
                <button
                  type="button"
                  className={btnSmall}
                  onClick={() => setOpen(m.id)}
                  aria-label={`Open ${memberName(m)}`}
                >
                  Open
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </TableCard>

      {open && <MemberDrawer id={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/** When the babies are due, or who looks after how many. */
function Register({ rows }: { rows: CommunityMember[] | undefined }) {
  const [by, setBy] = useState<"due" | "worker">("due");
  if (!rows)
    return (
      <Card title="Babies due by month">
        <Loader kind="report" size="sm" label="Loading" />
      </Card>
    );
  const active = rows.filter((m) => m.status === "active" && !m.deidentified);
  return (
    <Card
      title={by === "due" ? "Babies due by month" : "Women by worker"}
      tools={
        <Choices
          size="sm"
          label="Count the women by"
          value={by}
          onChange={setBy}
          options={[
            { value: "due", label: "Baby due" },
            { value: "worker", label: "Worker" },
          ]}
        />
      }
    >
      <div className="ngo-plot">
        <Figures
          items={[
            { label: "active women", value: active.length },
            {
              label: `visited in ${VISIT_EVERY} days`,
              value: active.filter((m) => visitedLately(m)).length,
            },
            by === "due"
              ? {
                  label: "due month not known",
                  value: active.filter((m) => !m.expected_delivery_month)
                    .length,
                }
              : {
                  label: "have no worker",
                  value: active.filter((m) => !m.assigned_worker).length,
                },
          ]}
        />
        <AxisBars
          label={by === "due" ? "Babies due by month" : "Women by worker"}
          yLabel="Women"
          xLabel={by === "due" ? "Month the baby is due" : "Looked after by"}
          height={232}
          bars={by === "due" ? dueBars(rows) : workerBars(rows)}
          series={[
            {
              key: "seen",
              label: `Visited in the last ${VISIT_EVERY} days`,
              tone: "main",
            },
            { key: "unseen", label: "Not visited", tone: "lime" },
          ]}
        />
      </div>
    </Card>
  );
}

function ToVisit({
  rows,
  onOpen,
}: {
  rows: CommunityMember[] | undefined;
  onOpen: (id: string) => void;
}) {
  const next = rows && toVisit(rows);
  return (
    <Card
      title="To visit"
      count={next?.length || undefined}
      note={`Not seen for ${VISIT_EVERY} days, soonest baby first`}
    >
      {!next ? (
        <ListSkeleton rows={5} />
      ) : next.length === 0 ? (
        <Empty
          icon={CheckCheck}
          tone="lime"
          title="Everyone was visited"
          text={`Each active woman was seen in the last ${VISIT_EVERY} days.`}
        />
      ) : (
        <ul className="ngo-list ngo-scroll">
          {next.map((m) => (
            <Item
              key={m.id}
              onClick={() => onOpen(m.id)}
              label={`See ${memberName(m)}`}
              lead={<Face id={m.id} size={42} palette="ngo" />}
              title={memberName(m)}
              sub={
                m.last_visit_at
                  ? `Last visit ${ago(m.last_visit_at)}`
                  : "Never visited"
              }
              end={
                m.expected_delivery_month && (
                  <span className="ngo-hint">
                    Due {monthWord(m.expected_delivery_month)}
                  </span>
                )
              }
            />
          ))}
        </ul>
      )}
      {rows && rows.length > 0 && (
        <div className="ngo-card-foot">
          <Facts
            items={[
              {
                label: "Not visited yet",
                value: rows.filter(
                  (m) => m.status === "active" && !m.last_visit_at
                ).length,
              },
              {
                label: "Nobody looks after her",
                value: rows.filter(
                  (m) => m.status === "active" && !m.assigned_worker
                ).length,
              },
            ]}
          />
        </div>
      )}
    </Card>
  );
}
