"use client";

import { useState } from "react";

import {
  useAllocateBand,
  useDecideApplication,
  useNgoApplications,
} from "@/features/ngo/hooks/useNgoBands";
import type { ApplicationStatus } from "@/features/ngo/types";
import { TableRowsSkeleton } from "@/features/ngo/components/NgoSkeletons";
import {
  PageHeader,
  btnSmall,
  btnSmallDangerSolid,
  btnSmallPrimary,
} from "@/features/ngo/components/ui";

const STATUS: Record<ApplicationStatus, string> = {
  pending:
    "border-[var(--c-moderate-border)] bg-[var(--c-moderate-soft)] text-[var(--c-moderate-text)]",
  approved:
    "border-[var(--c-stable-border)] bg-[var(--c-stable-soft)] text-[var(--c-stable-text)]",
  rejected:
    "border-[var(--c-high-border)] bg-[var(--c-high-soft)] text-[var(--c-high-text)]",
};

export default function NgoApplicationsPage() {
  const { data, isLoading } = useNgoApplications();
  const decide = useDecideApplication();
  const allocate = useAllocateBand();
  const busy = decide.isPending || allocate.isPending;
  // The application being rejected, and the reason typed so far.
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const closeReject = () => {
    setRejecting(null);
    setReason("");
  };

  return (
    <>
      <PageHeader
        title="Band applications"
        subtitle="Requests for a band from mothers and partner hospitals."
      />

      {(allocate.error || decide.error) && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-[var(--c-high-border)] bg-[var(--c-high-soft)] px-4 py-3 text-sm text-[var(--c-high-text)]"
        >
          {(allocate.error ?? decide.error)?.message}
        </p>
      )}

      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Applicant</th>
              <th className="px-4 py-3">Area</th>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3">Requested</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading && <TableRowsSkeleton cols={6} />}
            {data?.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {a.applicantName}
                </td>
                <td className="px-4 py-3 text-slate-600">{a.area}</td>
                <td className="px-4 py-3 text-slate-600">
                  {a.source === "mother_app" ? "Mother's app" : "Hospital"}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {new Date(a.requestedAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`whitespace-nowrap rounded-full border px-2.5 py-[3px] text-xs font-semibold capitalize leading-[1.35] ${STATUS[a.status]}`}
                  >
                    {a.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {a.status === "pending" && rejecting !== a.id && (
                    <div className="flex gap-2">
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
                      className="flex flex-col gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        decide.mutate(
                          { id: a.id, action: "reject", note: reason.trim() },
                          { onSuccess: closeReject }
                        );
                      }}
                    >
                      <label className="text-xs font-medium text-slate-700">
                        Reason (the applicant sees this)
                        <input
                          maxLength={500}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 outline-none hover:border-[var(--c-border-strong)] focus:border-teal-600 focus:shadow-[var(--ring-focus)] focus-visible:outline-none"
                        />
                      </label>
                      <div className="flex gap-2">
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
                      <span className="text-xs text-slate-600">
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
        </table>
      </div>
    </>
  );
}
