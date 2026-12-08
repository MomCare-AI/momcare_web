"use client";

import {
  AlertCircle,
  CheckSquare,
  HandHeart,
  Users,
  type LucideIcon,
} from "lucide-react";

import { StatValueSkeleton } from "@/features/ngo/components/NgoSkeletons";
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

  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">NGO Dashboard</h1>
      <p className="mt-1 text-sm text-slate-500">
        Welcome to the MomCare NGO portal.
      </p>

      {isError && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error instanceof Error
            ? error.message
            : "The overview could not be loaded."}
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, hint, Icon }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Icon size={15} aria-hidden />
              {label}
            </div>
            {value ? (
              <>
                <p className="mt-3 text-xl font-bold text-slate-900">{value}</p>
                {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
              </>
            ) : (
              <StatValueSkeleton />
            )}
          </div>
        ))}
      </div>

      <h2 className="mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">
        Band program
      </h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["In stock", bands?.inStock],
          ["Deployed", bands?.deployed],
          ["Needs attention", bands?.needsAttention],
          ["Pending applications", bands?.pendingApplications],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {label}
            </p>
            {value === undefined ? (
              <StatValueSkeleton />
            ) : (
              <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
