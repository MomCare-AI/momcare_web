"use client";

import { useState } from "react";
import {
  AlertCircle,
  BellRing,
  CalendarDays,
  CheckCheck,
  CheckSquare,
  ClipboardList,
  Clock3,
  HandHeart,
  HeartHandshake,
  Hourglass,
  PackageCheck,
  Send,
  Siren,
  Truck,
  Undo2,
  UserPlus,
  Users,
  Watch,
  type LucideIcon,
} from "lucide-react";

import { BAND_STATUS } from "@/features/ngo/components/bandStatus";
import {
  Card,
  Choices,
  Counters,
  Dot,
  Empty,
  Figures,
  Item,
  type Counter,
  type DotTone,
} from "@/features/ngo/components/blocks";
import {
  bandPicture,
  nextSteps,
  statusesIn,
  type BandSet,
  type StepKey,
} from "@/features/ngo/components/dashboardNumbers";
import { ListSkeleton } from "@/features/ngo/components/NgoSkeletons";
import { ErrorNote, PageHeader } from "@/features/ngo/components/ui";
import {
  useNGODashboard,
  useNgoCounts,
} from "@/features/ngo/hooks/useNGODashboard";
import { useNgoBandSummary } from "@/features/ngo/hooks/useNgoBands";
import { useNgoTasks } from "@/features/ngo/tasks/hooks";
import { TaskPill, dueWords, taskLook } from "@/features/ngo/tasks/taskLook";
import type { NgoCounts } from "@/features/ngo/types";
import { Loader } from "@/shared/ui/Loader";
import { AxisBars, ShareRows } from "@/shared/ui/charts";

export default function NgoDashboardPage() {
  const { data, isError, error } = useNGODashboard();
  const { data: bands } = useNgoBandSummary();
  const { data: counts } = useNgoCounts();

  const counters: Counter[] = [
    {
      key: "loans",
      label: "Bands on loan",
      value: data?.loansOpen,
      hint: data && `${data.loansDueThisWeek} due this week`,
      icon: HandHeart,
      href: "/ngo/bands",
      filled: true,
    },
    {
      key: "tasks",
      label: "Open tasks",
      value: data?.tasksOpen,
      hint: data && `${data.tasksOverdue} overdue`,
      icon: CheckSquare,
      tone: "soft",
      href: "/ngo/tasks",
    },
    {
      key: "team",
      label: "Active in the team",
      value: data?.membersActive,
      hint: data && `${data.invitesPending} invitations pending`,
      icon: Users,
      tone: "soft",
      href: "/ngo/settings",
    },
    {
      key: "awaiting",
      label: "Waiting for a band",
      value: data?.applicationsAwaitingBand,
      hint: "Approved, no band yet",
      icon: Hourglass,
      tone: "soft",
      href: "/ngo/applications",
    },
    {
      key: "stock",
      label: "In stock",
      value: bands?.inStock,
      hint: "Bands ready to lend",
      icon: PackageCheck,
      tone: "soft",
      href: "/ngo/bands",
    },
    {
      key: "deployed",
      label: "Deployed",
      value: bands?.deployed,
      hint: "With someone, sending or not",
      icon: Send,
      tone: "soft",
      href: "/ngo/bands",
    },
    {
      key: "attention",
      label: "Needs attention",
      value: bands?.needsAttention,
      hint: "Offline, low or recalled",
      icon: AlertCircle,
      tone: "high",
      href: "/ngo/bands",
    },
    {
      key: "pending",
      label: "Pending applications",
      value: bands?.pendingApplications,
      hint: "Not answered yet",
      icon: ClipboardList,
      tone: "soft",
      href: "/ngo/applications",
    },
  ];

  return (
    <div className="ngo-stack">
      <PageHeader
        title="NGO Dashboard"
        subtitle="Welcome to the MomCare NGO portal."
      />
      {isError && (
        <ErrorNote
          error={
            error instanceof Error
              ? error
              : new Error("The overview could not be loaded.")
          }
        />
      )}

      <Counters items={counters} across={4} label="At a glance" />

      <div className="ngo-split">
        <BandsCard counts={counts} failed={isError} />
        <NextCard counts={counts} failed={isError} />
      </div>
      <div className="ngo-split" data-even="true">
        <RequestsCard counts={counts} failed={isError} />
        <TasksCard />
      </div>
      <FieldCard counts={counts} failed={isError} />
    </div>
  );
}

type Part = { counts: NgoCounts | undefined; failed: boolean };

/** While its numbers are on their way, or never came. */
function NotYet({ failed }: { failed: boolean }) {
  return failed ? (
    <p className="ngo-hint">These numbers could not be loaded.</p>
  ) : (
    <Loader kind="report" size="sm" label="Loading" />
  );
}

/* ── Bands by status ───────────────────────────────────────────────────── */

function BandsCard({ counts, failed }: Part) {
  const [set, setSet] = useState<BandSet>("all");
  const picture = counts && bandPicture(counts.bands, set);
  return (
    <Card
      title="Bands by status"
      tools={
        <Choices
          size="sm"
          label="Which bands"
          value={set}
          onChange={setSet}
          options={[
            { value: "all", label: "All bands" },
            { value: "lent", label: "Lent out" },
            { value: "here", label: "With you" },
          ]}
        />
      }
      href="/ngo/bands"
      hrefLabel="Open the bands"
    >
      {!picture ? (
        <NotYet failed={failed} />
      ) : picture.total === 0 ? (
        <Empty
          icon={Watch}
          title={set === "lent" ? "No band is lent out" : "No bands yet"}
          text={
            set === "lent"
              ? "Give one to an approved applicant and it shows here."
              : "Add your first bands on the Bands page."
          }
        />
      ) : (
        <div className="ngo-plot">
          <Figures
            items={
              set === "lent"
                ? [
                    { label: "lent out", value: picture.total },
                    { label: "need a look", value: picture.needLook },
                    { label: "due this week", value: counts.loansDueThisWeek },
                  ]
                : [
                    {
                      label: set === "all" ? "bands in all" : "with you",
                      value: picture.total,
                    },
                    { label: "ready to lend", value: picture.free },
                    set === "all"
                      ? { label: "need a look", value: picture.needLook }
                      : {
                          label: "requests waiting for one",
                          value: counts.applications.awaitingBand,
                        },
                  ]
            }
          />
          <AxisBars
            label="Bands by status"
            yLabel="Bands"
            xLabel="Status now"
            legend={false}
            height={308}
            bars={picture.bars}
            series={statusesIn(set).map((s) => ({
              key: s,
              label: "Bands",
              tone: BAND_STATUS[s].chart,
            }))}
          />
        </div>
      )}
    </Card>
  );
}

/* ── What to do next ───────────────────────────────────────────────────── */

const STEP: Record<
  StepKey,
  {
    title: string;
    text: string;
    href: string;
    Icon: LucideIcon;
    tone: DotTone;
  }
> = {
  emergencies: {
    title: "Emergencies to answer",
    text: "Any NGO nearby may accept",
    href: "/ngo/emergencies",
    Icon: Siren,
    tone: "high",
  },
  overdue: {
    title: "Tasks past their date",
    text: "Finish or hand over",
    href: "/ngo/tasks",
    Icon: Clock3,
    tone: "soft",
  },
  pending: {
    title: "Applications to decide",
    text: "Approve or reject",
    href: "/ngo/applications",
    Icon: ClipboardList,
    tone: "soft",
  },
  awaiting: {
    title: "Approved, waiting for a band",
    text: "Give each one a band",
    href: "/ngo/applications",
    Icon: Hourglass,
    tone: "soft",
  },
  bands: {
    title: "Bands that need a look",
    text: "Offline, low battery or recalled",
    href: "/ngo/bands",
    Icon: BellRing,
    tone: "soft",
  },
  returns: {
    title: "Bands due back this week",
    text: "Call and arrange the return",
    href: "/ngo/bands",
    Icon: Undo2,
    tone: "soft",
  },
  unassigned: {
    title: "Tasks nobody has taken",
    text: "Take one or pass it on",
    href: "/ngo/tasks",
    Icon: UserPlus,
    tone: "soft",
  },
};

function NextCard({ counts, failed }: Part) {
  const steps = counts && nextSteps(counts);
  return (
    <Card title="What to do next" count={steps?.length || undefined}>
      {!steps ? (
        failed ? (
          <NotYet failed />
        ) : (
          <ListSkeleton rows={5} />
        )
      ) : steps.length === 0 ? (
        <Empty
          icon={CheckCheck}
          tone="lime"
          title="Nothing is waiting"
          text="New requests, tasks and returns appear here."
        />
      ) : (
        <ul className="ngo-list">
          {steps.map(({ key, count }) => {
            const s = STEP[key];
            return (
              <Item
                key={key}
                href={s.href}
                lead={<Dot icon={s.Icon} tone={s.tone} size={19} />}
                title={s.title}
                sub={s.text}
                end={<span className="ngo-item-num">{count}</span>}
              />
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/* ── Requests ──────────────────────────────────────────────────────────── */

function RequestsCard({ counts, failed }: Part) {
  const [show, setShow] = useState<"requests" | "loans">("requests");
  const a = counts?.applications;
  const slices =
    a && show === "requests"
      ? ([
          {
            key: "pending",
            label: "Not answered",
            value: a.pending,
            tone: "lime",
          },
          {
            key: "awaiting",
            label: "Approved, waiting for a band",
            value: a.awaitingBand,
            tone: "medium",
          },
          {
            key: "given",
            label: "Band given",
            value: a.bandGiven,
            tone: "main",
          },
          {
            key: "rejected",
            label: "Not approved",
            value: a.rejected,
            tone: "none",
          },
        ] as const)
      : ([
          {
            key: "mothers",
            label: "With a mother",
            value: counts?.lentToMothers ?? 0,
            tone: "main",
          },
          {
            key: "hospitals",
            label: "With a hospital",
            value: counts?.lentToHospitals ?? 0,
            tone: "green",
          },
        ] as const);
  const total = slices.reduce((n, x) => n + x.value, 0);
  return (
    <Card
      title={show === "requests" ? "Requests for a band" : "Who has a band"}
      tools={
        <Choices
          size="sm"
          label="Show"
          value={show}
          onChange={setShow}
          options={[
            { value: "requests", label: "Requests" },
            { value: "loans", label: "On loan" },
          ]}
        />
      }
    >
      {!counts ? (
        <NotYet failed={failed} />
      ) : total === 0 ? (
        <Empty
          icon={ClipboardList}
          title={
            show === "requests" ? "No one has asked yet" : "No band is on loan"
          }
        />
      ) : (
        <>
          <p className="ngo-lead">
            <b>{total}</b>{" "}
            {show === "requests"
              ? `${total === 1 ? "request" : "requests"} so far`
              : `${total === 1 ? "band" : "bands"} on loan now`}
          </p>
          <ShareRows
            label={
              show === "requests"
                ? "Requests by where they stand"
                : "Bands on loan by who has them"
            }
            slices={[...slices]}
          />
        </>
      )}
    </Card>
  );
}

/* ── Open tasks ────────────────────────────────────────────────────────── */

function TasksCard() {
  const tasks = useNgoTasks("open");
  const first = tasks.data?.slice(0, 5);
  return (
    <Card
      title="Open tasks"
      count={tasks.data?.length || undefined}
      href="/ngo/tasks"
      hrefLabel="Open the tasks"
    >
      <ErrorNote error={tasks.error} />
      {tasks.isLoading && <ListSkeleton rows={4} />}
      {first?.length === 0 && (
        <Empty
          icon={CheckSquare}
          tone="lime"
          title="No open tasks"
          text="Follow-ups the portal opens for your team show here."
        />
      )}
      {!!first?.length && (
        <ul className="ngo-list">
          {first.map((t) => {
            const { Icon, tone } = taskLook(t);
            return (
              <Item
                key={t.id}
                lead={<Dot icon={Icon} tone={tone} size={19} />}
                title={t.title}
                sub={`${dueWords(t)} · ${t.assigned_to?.name ?? "Unassigned"}`}
                end={<TaskPill task={t} />}
              />
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/* ── The rest of the work ──────────────────────────────────────────────── */

function FieldCard({ counts, failed }: Part) {
  if (!counts || failed) return null;
  const free = counts.ambulances;
  const rows = [
    {
      key: "programs",
      label: "Active programs",
      value: counts.programsActive,
      icon: HeartHandshake,
      tone: "soft",
      href: "/ngo/programs",
    },
    {
      key: "women",
      label: "Women in a program",
      value: counts.beneficiariesActive,
      icon: Users,
      tone: "soft",
      href: "/ngo/beneficiaries",
    },
    {
      key: "camps",
      label: "Camps coming up",
      value: counts.campsUpcoming,
      icon: CalendarDays,
      tone: "soft",
      href: "/ngo/camps",
    },
    {
      key: "ambulances",
      label: "Ambulances free",
      value: free && free.available,
      hint: free ? `${free.busy} busy, ${free.off} off duty` : undefined,
      icon: Truck,
      tone: "soft",
      href: "/ngo/fleet",
    },
  ] as const;
  // A part this server does not send is left out, never shown as zero.
  const known = rows.flatMap((r) =>
    r.value === null ? [] : [{ ...r, value: r.value }]
  );
  if (!known.length) return null;
  return (
    <Counters items={known} across={known.length} label="Work in the field" />
  );
}
