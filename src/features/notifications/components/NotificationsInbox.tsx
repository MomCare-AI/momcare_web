"use client";

import { useState } from "react";
import Link from "next/link";

import { Pager } from "@/features/platform-admin/components/Pager";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import {
  useMarkAllRead,
  useMarkRead,
  useNotificationPrefs,
  useNotifications,
  useSetNotificationPrefs,
} from "../hooks";
import type { NotificationFilters } from "../types";
import { TARGET_WORDS, targetHref } from "../words";

const FILTERS: { value: NotificationFilters["read"]; label: string }[] = [
  { value: "unread", label: "Unread" },
  { value: "", label: "All" },
  { value: "read", label: "Read" },
];

function Preferences() {
  const prefs = useNotificationPrefs();
  const set = useSetNotificationPrefs();
  return (
    <Card style={{ marginTop: 20 }}>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">Email</h2>
          <p className="mc-card-sub">
            Which of these reach your inbox as well as this page.
          </p>
        </div>
      </CardHeader>
      <CardBody>
        {prefs.isPending ? (
          <p className="mc-hint">Loading…</p>
        ) : prefs.isError ? (
          <p className="mc-hint" role="alert">
            Your email choices could not be loaded.
          </p>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            <label className="mc-check">
              <input type="checkbox" checked disabled />
              Critical alerts (always on: a high-risk alert cannot be muted)
            </label>
            <label className="mc-check">
              <input
                type="checkbox"
                checked={prefs.data.email_non_critical}
                disabled={set.isPending}
                onChange={(e) =>
                  set.mutate({ email_non_critical: e.target.checked })
                }
              />
              Other alerts when they are escalated (medium-risk)
            </label>
            {set.isError && (
              <span className="mc-field-error" role="alert">
                {set.error.message}
              </span>
            )}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

/** Everything the system has told this person: new join requests, lab reports, device trouble, alerts. */
export function NotificationsInbox() {
  const [read, setRead] = useState<NotificationFilters["read"]>("unread");
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error } = useNotifications({ read, page });
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();

  return (
    <>
      <div className="mc-head">
        <div>
          <h1 className="mc-h1">Notifications</h1>
          <p className="mc-sub">
            Things that need you: new patient requests, lab reports to check,
            device problems and alerts. These are only yours.
          </p>
        </div>
        <button
          type="button"
          className="mc-btn-ghost"
          disabled={!data || data.unread_count === 0 || markAll.isPending}
          onClick={() => markAll.mutate()}
        >
          Mark all as read
        </button>
      </div>

      <nav className="mc-tabs" aria-label="Show" style={{ marginBottom: 12 }}>
        {FILTERS.map((f) => (
          <button
            key={f.label}
            type="button"
            className="mc-tab"
            aria-current={read === f.value ? "page" : undefined}
            onClick={() => {
              setRead(f.value);
              setPage(1);
            }}
          >
            {f.label}
            {f.value === "unread" && data ? ` (${data.unread_count})` : ""}
          </button>
        ))}
      </nav>

      <Card>
        {isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={4} variant="plain" />
            </div>
          </CardBody>
        ) : isError ? (
          <CardBody>
            <EmptyState
              title="Could not load your notifications"
              text={
                error?.message ??
                "This is not confirmation that there are none."
              }
            />
          </CardBody>
        ) : data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              title={
                read === "unread" ? "You are all caught up" : "Nothing here"
              }
              text={
                read === "unread"
                  ? "No unread notifications."
                  : "No notifications match."
              }
            />
          </CardBody>
        ) : (
          <div className="mc-rows">
            {data.results.map((n) => {
              const href = targetHref(n.target);
              return (
                <div
                  key={n.id}
                  className="mc-row"
                  style={{ alignItems: "flex-start" }}
                >
                  <div className="mc-row-main">
                    <div
                      className="mc-row-title"
                      style={{ fontWeight: n.is_read ? 400 : 650 }}
                    >
                      {n.message}
                    </div>
                    <div className="mc-row-meta">
                      {n.notification_type_display} ·{" "}
                      {formatDateTime(n.created_at)}
                    </div>
                    {href && n.target && (
                      <Link
                        href={href}
                        className="mc-link"
                        onClick={() => {
                          if (!n.is_read) markRead.mutate(n.id);
                        }}
                      >
                        {TARGET_WORDS[n.target.kind] ?? "Open"}
                      </Link>
                    )}
                  </div>
                  {n.is_read ? (
                    <span className="mc-badge mc-badge-neutral">Read</span>
                  ) : (
                    <button
                      type="button"
                      className="mc-btn-ghost mc-btn-sm"
                      aria-label={`Mark as read: ${n.message}`}
                      disabled={markRead.isPending}
                      onClick={() => markRead.mutate(n.id)}
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
      {data && (
        <Pager
          page={data.page}
          totalPages={data.total_pages}
          count={data.count}
          onPage={setPage}
        />
      )}
      <Preferences />
    </>
  );
}
