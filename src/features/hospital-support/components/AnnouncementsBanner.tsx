"use client";

import { Megaphone } from "lucide-react";

import {
  useAnnouncements,
  useDismissAnnouncement,
} from "@/features/support/hooks";
import { formatZoned } from "@/shared/lib/zoned";

/** Notices from the MomCare team aimed at this account; each can be hidden for good. */
export function AnnouncementsBanner({ zone }: { zone: string | null }) {
  const { data } = useAnnouncements();
  const dismiss = useDismissAnnouncement();
  if (!data?.length) return null;
  return (
    <section
      aria-label="Announcements"
      style={{ display: "grid", gap: 10, marginBottom: 16 }}
    >
      {data.map((a) => {
        const window =
          a.severity === "maintenance" && (a.starts_at || a.ends_at)
            ? [
                a.starts_at && formatZoned(a.starts_at, zone),
                a.ends_at && formatZoned(a.ends_at, zone),
              ]
                .filter(Boolean)
                .join(" to ")
            : null;
        return (
          <div key={a.id} className="mc-notice" data-severity={a.severity}>
            <span
              className="mc-dot"
              data-tone={a.severity === "warning" ? "high" : "lime"}
            >
              <Megaphone size={19} strokeWidth={1.9} aria-hidden />
            </span>
            <p className="mc-notice-text">
              <b>
                {a.severity_display}: {a.title}
              </b>{" "}
              <span style={{ whiteSpace: "pre-wrap" }}>{a.body}</span>{" "}
              {window && <span className="mc-notice-when">{window}</span>}
            </p>
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              aria-label={`Dismiss ${a.title}`}
              disabled={dismiss.isPending}
              onClick={() => dismiss.mutate(a.id)}
            >
              Dismiss
            </button>
          </div>
        );
      })}
    </section>
  );
}
