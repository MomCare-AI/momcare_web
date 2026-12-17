"use client";

import { Megaphone } from "lucide-react";

import {
  useAnnouncements,
  useDismissAnnouncement,
} from "@/features/support/hooks";
import { formatZoned } from "@/shared/lib/zoned";

import { SEVERITY_ALERT } from "../words";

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
          <div
            key={a.id}
            className={`mc-alert ${SEVERITY_ALERT[a.severity]}`}
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 14,
              // The grid's gap spaces them; .mc-alert's own bottom margin
              // would double it.
              marginBottom: 0,
            }}
          >
            <Megaphone
              size={16}
              strokeWidth={2}
              aria-hidden
              style={{ marginTop: 2, flex: "none" }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600 }}>
                {a.severity_display}: {a.title}
              </div>
              <div style={{ whiteSpace: "pre-wrap", marginTop: 4 }}>
                {a.body}
              </div>
              {window && (
                <div
                  className="mc-hint"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {window}
                </div>
              )}
            </div>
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
