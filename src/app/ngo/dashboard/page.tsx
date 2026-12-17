"use client";

import {
  AlertCircle,
  CheckSquare,
  ClipboardList,
  HandHeart,
  Truck,
  Users,
  Watch,
  type LucideIcon,
} from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/features/ngo/components/ui";
import { useNGODashboard } from "@/features/ngo/hooks/useNGODashboard";
import { useNgoBandSummary } from "@/features/ngo/hooks/useNgoBands";

interface Card {
  label: string;
  value: string | undefined;
  hint?: string;
  Icon: LucideIcon;
}

export default function NgoDashboardPage() {
  const { data, isError, error } = useNGODashboard();
  const { data: bands } = useNgoBandSummary();

  const cards: Card[] = [
    {
      label: "Bands on loan",
      value: data && `${data.loansOpen} open`,
      hint: data && `${data.loansDueThisWeek} due this week`,
      Icon: HandHeart,
    },
    {
      label: "Tasks",
      value: data && `${data.tasksOpen} open`,
      hint: data && `${data.tasksOverdue} overdue`,
      Icon: CheckSquare,
    },
    {
      label: "Team",
      value: data && `${data.membersActive} active`,
      hint: data && `${data.invitesPending} invitations pending`,
      Icon: Users,
    },
    {
      label: "Waiting for a band",
      value: data && `${data.applicationsAwaitingBand} approved`,
      hint: "Approved applications with no band yet",
      Icon: AlertCircle,
    },
  ];

  const programme: Card[] = [
    { label: "In stock", value: fmt(bands?.inStock), Icon: Watch },
    { label: "Deployed", value: fmt(bands?.deployed), Icon: Truck },
    {
      label: "Needs attention",
      value: fmt(bands?.needsAttention),
      Icon: AlertCircle,
    },
    {
      label: "Pending applications",
      value: fmt(bands?.pendingApplications),
      Icon: ClipboardList,
    },
  ];

  return (
    <>
      <PageHeader
        title="NGO Dashboard"
        subtitle="Welcome to the MomCare NGO portal."
      />

      {isError && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-[var(--c-high-border)] bg-[var(--c-high-soft)] px-4 py-3 text-sm text-[var(--c-high-text)]"
        >
          {error instanceof Error
            ? error.message
            : "The overview could not be loaded."}
        </p>
      )}

      <Tiles cards={cards} />

      <h2 className="mc-section-title mt-2">Band program</h2>
      <Tiles cards={programme} />
    </>
  );
}

/** A number, or nothing while it is still loading. */
function fmt(value: number | undefined): string | undefined {
  return value === undefined ? undefined : String(value);
}

/** One row of the hospital portal's KPI tiles (icon, label, value, note). */
function Tiles({ cards }: { cards: Card[] }) {
  return (
    <section className="mc-kpis mc-kpis-4col">
      {cards.map(({ label, value, hint, Icon }) => (
        <div key={label} className="mc-kpi">
          <div className="mc-kpi-top">
            <span className="mc-kpi-label">{label}</span>
            <span className="mc-kpi-icon mc-kpi-icon-brand">
              <Icon size={17} strokeWidth={1.9} aria-hidden />
            </span>
          </div>
          {value ? (
            <>
              <span className="mc-kpi-value">{value}</span>
              {hint && <span className="mc-kpi-foot">{hint}</span>}
            </>
          ) : (
            <Skeleton className="my-1 h-7 w-24" aria-hidden />
          )}
        </div>
      ))}
    </section>
  );
}
