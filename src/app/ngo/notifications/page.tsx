"use client";

import { useState } from "react";

import {
  ErrorNote,
  PageHeader,
  Pill,
  btnGhost,
  btnSmall,
} from "@/features/ngo/components/ui";
import {
  useMarkRead,
  useNotifications,
} from "@/features/ngo/notifications/hooks";

export default function NgoNotificationsPage() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const feed = useNotifications(unreadOnly, page);
  const mark = useMarkRead();
  const unread = feed.data?.unread_count ?? 0;

  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle="Notices for you and your team."
        action={
          <button
            type="button"
            className={btnGhost}
            disabled={unread === 0 || mark.isPending}
            onClick={() => mark.mutate("all")}
          >
            Mark all as read
          </button>
        }
      />

      <div className="mt-6 flex gap-2">
        {(
          [
            [false, "All"],
            [true, "Unread"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={label}
            type="button"
            aria-pressed={unreadOnly === value}
            onClick={() => {
              setUnreadOnly(value);
              setPage(1);
            }}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              unreadOnly === value
                ? "bg-teal-600 text-white"
                : "border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {label}
            {value && unread > 0 ? ` (${unread})` : ""}
          </button>
        ))}
      </div>

      <ErrorNote error={feed.error ?? mark.error} />

      <ul className="mt-4 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {feed.isLoading && (
          <li className="px-4 py-6 text-sm text-slate-500">Loading…</li>
        )}
        {feed.data?.results.length === 0 && (
          <li className="px-4 py-6 text-sm text-slate-500">
            {unreadOnly ? "You are all caught up." : "No notifications yet."}
          </li>
        )}
        {feed.data?.results.map((n) => (
          <li
            key={n.id}
            className={`flex items-start justify-between gap-4 px-4 py-3.5 ${
              n.is_read ? "" : "bg-teal-50/40"
            }`}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone={n.is_read ? "slate" : "teal"}>
                  {n.notification_type_display}
                </Pill>
                <span className="text-xs tabular-nums text-slate-400">
                  {new Date(n.created_at).toLocaleString()}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-800">{n.message}</p>
            </div>
            {!n.is_read && (
              <button
                type="button"
                className={btnSmall}
                disabled={mark.isPending}
                onClick={() => mark.mutate(n.id)}
              >
                Mark read
              </button>
            )}
          </li>
        ))}
      </ul>

      {feed.data && (feed.data.next || page > 1) && (
        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            className={btnGhost}
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Newer
          </button>
          <span className="text-sm text-slate-500">Page {page}</span>
          <button
            type="button"
            className={btnGhost}
            disabled={!feed.data.next}
            onClick={() => setPage(page + 1)}
          >
            Older
          </button>
        </div>
      )}
    </>
  );
}
