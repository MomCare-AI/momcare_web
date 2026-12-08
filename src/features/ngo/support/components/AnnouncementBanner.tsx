"use client";

import {
  useAnnouncements,
  useDismissAnnouncement,
} from "@/features/support/hooks";
import type { AnnouncementSeverity } from "@/features/support/types";

const LOOK: Record<AnnouncementSeverity, string> = {
  info: "border-teal-200 bg-teal-50 text-teal-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  maintenance: "border-slate-300 bg-slate-100 text-slate-800",
};

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString() : null;

/** Notices from the MomCare team aimed at this account; each can be hidden for good. */
export function AnnouncementBanner() {
  const { data } = useAnnouncements();
  const dismiss = useDismissAnnouncement();
  if (!data?.length) return null;
  return (
    <section aria-label="Announcements" className="mb-6 space-y-3">
      {data.map((a) => {
        const window =
          a.severity === "maintenance" && (a.starts_at || a.ends_at)
            ? [when(a.starts_at), when(a.ends_at)].filter(Boolean).join(" to ")
            : null;
        return (
          <div
            key={a.id}
            className={`flex items-start justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${LOOK[a.severity]}`}
          >
            <div>
              <p className="font-semibold">
                {a.severity_display}: {a.title}
              </p>
              <p className="mt-1 whitespace-pre-wrap">{a.body}</p>
              {window && <p className="mt-1 text-xs">{window}</p>}
            </div>
            <button
              type="button"
              aria-label={`Dismiss ${a.title}`}
              disabled={dismiss.isPending}
              onClick={() => dismiss.mutate(a.id)}
              className="shrink-0 rounded-lg border border-current px-3 py-1.5 text-xs font-medium opacity-80 hover:opacity-100 disabled:opacity-50"
            >
              Dismiss
            </button>
          </div>
        );
      })}
    </section>
  );
}
