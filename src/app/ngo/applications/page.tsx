"use client";

import { useState } from "react";

import {
  useAllocateBand,
  useDecideApplication,
  useNgoApplications,
} from "@/features/ngo/hooks/useNgoBands";
import type { ApplicationStatus } from "@/features/ngo/types";
import { TableRowsSkeleton } from "@/features/ngo/components/NgoSkeletons";
import { PageHeader } from "@/features/ngo/components/ui";

const STATUS: Record<ApplicationStatus, string> = {
  pending: "bg-amber-50 text-amber-800",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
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
          className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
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
                    className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${STATUS[a.status]}`}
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
                        className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700 disabled:bg-slate-300"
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
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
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
                          className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                        />
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={busy || reason.trim().length === 0}
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:bg-slate-300"
                        >
                          Confirm reject
                        </button>
                        <button
                          type="button"
                          onClick={closeReject}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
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
                        className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700 disabled:bg-slate-300"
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
