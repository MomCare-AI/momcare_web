"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { ArrowRight, BellOff, CheckCheck, X } from "lucide-react";

import { Panel, Side, Split } from "@/features/daily-work/parts";
import { ago, dayName, stamp } from "@/features/daily-work/when";
import { Pager } from "@/features/platform-admin/components/Pager";
import { ShareRows } from "@/shared/ui/charts";
import { EmptyState } from "@/shared/ui/EmptyState";
import { PageHeader } from "@/shared/ui/PageHeader";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { Switch } from "@/shared/ui/Switch";

import {
  useMarkAllRead,
  useMarkRead,
  useNotificationPrefs,
  useNotifications,
  useSetNotificationPrefs,
} from "../hooks";
import { kindOf, typeShare } from "../kinds";
import type { NotificationFilters, StaffNotification } from "../types";
import { TARGET_WORDS, targetHref } from "../words";
import s from "./notifications.module.css";

const FILTERS: { value: NotificationFilters["read"]; label: string }[] = [
  { value: "unread", label: "Unread" },
  { value: "", label: "All" },
  { value: "read", label: "Read" },
];

function Preferences() {
  const prefs = useNotificationPrefs();
  const set = useSetNotificationPrefs();
  return (
    <Panel
      title="Email"
      note="Which of these reach your inbox as well as this page."
    >
      {prefs.isPending ? (
        <RowSkeleton count={2} variant="plain" />
      ) : prefs.isError ? (
        <p className="mc-hint" role="alert">
          Your email choices could not be loaded.
        </p>
      ) : (
        <div className={s.prefs}>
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
    </Panel>
  );
}

/** Notifications under a heading for each day: today, yesterday, then dates. */
function byDay(rows: StaffNotification[]) {
  const days: { name: string; rows: StaffNotification[] }[] = [];
  for (const n of rows) {
    const name = dayName(n.created_at);
    const last = days[days.length - 1];
    if (last?.name === name) last.rows.push(n);
    else days.push({ name, rows: [n] });
  }
  return days;
}

/** Everything the system has told this person: new join requests, lab reports, device trouble, alerts. */
export function NotificationsInbox() {
  const [read, setRead] = useState<NotificationFilters["read"]>("unread");
  const [page, setPage] = useState(1);
  const [type, setType] = useState<string | null>(null);
  const { data, isPending, isError, error } = useNotifications({ read, page });
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const rows = data?.results ?? [];
  const shown = type ? rows.filter((n) => n.notification_type === type) : rows;

  const list = (
    <Panel
      flush
      title="Your notifications"
      count={data?.count}
      aside={
        <>
          {type && (
            <button
              type="button"
              className="mc-picked"
              onClick={() => setType(null)}
            >
              Showing {shown.length} of {rows.length}
              <X size={16} strokeWidth={1.9} aria-hidden />
              <span className="sr-only">Show every notification</span>
            </button>
          )}
          <Switch
            label="Show"
            options={FILTERS.map((f) => ({
              value: f.value,
              label:
                f.value === "unread" && data
                  ? `${f.label} (${data.unread_count})`
                  : f.label,
            }))}
            value={read}
            onChange={(next) => {
              setRead(next);
              setPage(1);
              setType(null);
            }}
          />
        </>
      }
    >
      {isPending ? (
        <RowSkeleton count={4} variant="plain" />
      ) : isError ? (
        <EmptyState
          title="Could not load your notifications"
          text={
            error?.message ?? "This is not confirmation that there are none."
          }
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={
            read === "unread" ? (
              <CheckCheck size={20} strokeWidth={1.9} aria-hidden />
            ) : (
              <BellOff size={20} strokeWidth={1.9} aria-hidden />
            )
          }
          title={read === "unread" ? "You are all caught up" : "Nothing here"}
          text={
            read === "unread"
              ? "No unread notifications."
              : "No notifications match."
          }
        />
      ) : (
        byDay(shown).map((day) => (
          <Fragment key={day.name}>
            <h3 className={s.day}>{day.name}</h3>
            {day.rows.map((n) => {
              const href = targetHref(n.target, n.notification_type);
              const { icon: Icon, tone } = kindOf(n);
              return (
                <div
                  key={n.id}
                  className={`mc-row ${s.note}`}
                  data-unread={!n.is_read || undefined}
                >
                  <span className="mc-dot" data-tone={tone} aria-hidden>
                    <Icon size={19} strokeWidth={1.9} />
                  </span>
                  <div>
                    <div className={s.message}>{n.message}</div>
                    <div className={s.meta}>
                      {!n.is_read && <span className={s.new}>New</span>}
                      <span>
                        {n.notification_type_display} ·{" "}
                        <time
                          dateTime={n.created_at}
                          title={stamp(n.created_at)}
                        >
                          {ago(n.created_at)}
                        </time>
                      </span>
                    </div>
                    {href && n.target && (
                      <Link
                        href={href}
                        className={s.go}
                        onClick={() => {
                          if (!n.is_read) markRead.mutate(n.id);
                        }}
                      >
                        {n.notification_type.startsWith("care_message")
                          ? "Open her messages"
                          : (TARGET_WORDS[n.target.kind] ?? "Open")}
                        <ArrowRight size={16} strokeWidth={1.9} aria-hidden />
                      </Link>
                    )}
                  </div>
                  {n.is_read ? (
                    <span className={`mc-badge mc-badge-neutral ${s.end}`}>
                      Read
                    </span>
                  ) : (
                    <button
                      type="button"
                      className={`mc-btn-ghost mc-btn-sm ${s.end}`}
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
          </Fragment>
        ))
      )}
      {data && data.total_pages > 1 && (
        <div className={s.pages}>
          <Pager
            page={data.page}
            totalPages={data.total_pages}
            count={data.count}
            onPage={(next) => {
              setPage(next);
              setType(null);
            }}
          />
        </div>
      )}
    </Panel>
  );

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Things that need you. These are only yours."
        actions={
          <button
            type="button"
            className="mc-btn-ghost"
            disabled={!data || data.unread_count === 0 || markAll.isPending}
            onClick={() => markAll.mutate()}
          >
            <CheckCheck size={17} strokeWidth={1.9} aria-hidden />
            Mark all as read
          </button>
        }
      />
      <Split wide="list">
        {list}
        <Side>
          {rows.length > 0 && (
            <Panel
              title="What they are about"
              note={
                data && data.count > rows.length
                  ? `This page: ${rows.length} of ${data.count}`
                  : undefined
              }
            >
              <ShareRows
                label="Notifications by what they are about"
                slices={typeShare(rows)}
                picked={type}
                onPick={(key) => setType(type === key ? null : key)}
              />
            </Panel>
          )}
          <Preferences />
        </Side>
      </Split>
    </>
  );
}
