"use client";

import Link from "next/link";
import { useState } from "react";
import { BellOff, CheckCheck, CircleCheck } from "lucide-react";

import {
  Card,
  Choices,
  Dot,
  Empty,
  Item,
} from "@/features/ngo/components/blocks";
import { ListSkeleton } from "@/features/ngo/components/NgoSkeletons";
import {
  ErrorNote,
  PageHeader,
  btnGhost,
  btnSmall,
} from "@/features/ngo/components/ui";
import { clock, dayWord } from "@/features/ngo/components/when";
import {
  useMarkRead,
  useNotifications,
} from "@/features/ngo/notifications/hooks";
import { byDay, iconOf, pageOf } from "@/features/ngo/notifications/look";
import type { NgoNotification } from "@/features/ngo/notifications/api";
import { ShareRows } from "@/shared/ui/charts";

const SHARE_TONES = ["main", "lime", "green", "ink", "soft"] as const;

export default function NgoNotificationsPage() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const feed = useNotifications(unreadOnly, page);
  const mark = useMarkRead();
  const unread = feed.data?.unread_count ?? 0;
  const notices = feed.data?.results;

  return (
    <div className="ngo-stack">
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
            <CheckCheck size={17} strokeWidth={1.9} aria-hidden />
            Mark all as read
          </button>
        }
      />

      <ErrorNote error={feed.error ?? mark.error} />

      <div className="ngo-split">
        <Card
          title="Notices"
          tools={
            <Choices
              size="sm"
              label="Which notices"
              value={unreadOnly ? "unread" : "all"}
              onChange={(v) => {
                setUnreadOnly(v === "unread");
                setPage(1);
              }}
              options={[
                { value: "all", label: "All" },
                {
                  value: "unread",
                  label: "Unread",
                  count: unread > 0 ? unread : undefined,
                },
              ]}
            />
          }
        >
          {feed.isLoading && <ListSkeleton rows={6} />}
          {notices?.length === 0 && (
            <Empty
              icon={unreadOnly ? CircleCheck : BellOff}
              tone={unreadOnly ? "lime" : "soft"}
              title={
                unreadOnly ? "You are all caught up." : "No notifications yet."
              }
            />
          )}
          {notices &&
            byDay(notices).map((d) => (
              <section key={d.day} className="ngo-daygroup">
                <h3 className="ngo-h3">{dayWord(d.notices[0].created_at)}</h3>
                <ul className="ngo-list">
                  {runs(d.notices).map((run) =>
                    run.length >= GROUP_FROM ? (
                      <NoticeGroup
                        key={run[0].id}
                        run={run}
                        busy={mark.isPending}
                        onRead={(id) => mark.mutate(id)}
                      />
                    ) : (
                      run.map((n) => (
                        <Notice
                          key={n.id}
                          n={n}
                          busy={mark.isPending}
                          onRead={() => mark.mutate(n.id)}
                        />
                      ))
                    )
                  )}
                </ul>
              </section>
            ))}
          {feed.data && (feed.data.next || page > 1) && (
            <div className="ngo-pager">
              <button
                type="button"
                className={btnGhost}
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Newer
              </button>
              <span className="ngo-hint">Page {page}</span>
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
        </Card>
        {!!notices?.length && (
          <Kinds notices={notices} total={feed.data!.count} unread={unread} />
        )}
      </div>
    </div>
  );
}

/** From this many notices in a row with the same words, they share a row. */
const GROUP_FROM = 3;

/** Notices in a row with the same kind and the same words, kept in order. */
function runs(notices: NgoNotification[]): NgoNotification[][] {
  const out: NgoNotification[][] = [];
  for (const n of notices) {
    const last = out[out.length - 1];
    if (
      last &&
      last[0].notification_type === n.notification_type &&
      last[0].message === n.message
    ) {
      last.push(n);
    } else {
      out.push([n]);
    }
  }
  return out;
}

/** Sixteen "New band application" notices read as one row, which opens. */
function NoticeGroup({
  run,
  busy,
  onRead,
}: {
  run: NgoNotification[];
  busy: boolean;
  onRead: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const first = run[0];
  const unread = run.filter((n) => !n.is_read);
  const href = pageOf(first);
  return (
    <>
      <Item
        lead={
          <Dot
            icon={iconOf(first.notification_type)}
            tone={unread.length ? "main" : "soft"}
            size={18}
          />
        }
        title={
          <>
            {unread.length > 0 && (
              <i className="ngo-unread" aria-label="Unread" />
            )}
            {first.notification_type_display}{" "}
            <span className="ngo-count-badge">×{run.length}</span>
          </>
        }
        sub={
          <>
            <span>{first.message}</span>{" "}
            <span className="ngo-faint">
              {clock(run[run.length - 1].created_at)} to{" "}
              {clock(first.created_at)}
            </span>
          </>
        }
        end={
          <span className="ngo-actions ngo-notice-acts">
            {href && (
              <Link href={href} className={btnSmall}>
                See it
              </Link>
            )}
            {unread.length > 0 && (
              <button
                type="button"
                className={btnSmall}
                disabled={busy}
                onClick={() => unread.forEach((n) => onRead(n.id))}
              >
                Mark all read
              </button>
            )}
            <button
              type="button"
              className={btnSmall}
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? "Hide" : "Show each"}
            </button>
          </span>
        }
      />
      {open &&
        run.map((n) => (
          <Notice key={n.id} n={n} busy={busy} onRead={() => onRead(n.id)} />
        ))}
    </>
  );
}

function Notice({
  n,
  busy,
  onRead,
}: {
  n: NgoNotification;
  busy: boolean;
  onRead: () => void;
}) {
  const href = pageOf(n);
  return (
    <Item
      lead={
        <Dot
          icon={iconOf(n.notification_type)}
          tone={n.is_read ? "soft" : "main"}
          size={18}
        />
      }
      title={
        <>
          {!n.is_read && <i className="ngo-unread" aria-label="Unread" />}
          {n.notification_type_display}
        </>
      }
      sub={
        <>
          <span>{n.message}</span>{" "}
          <span className="ngo-faint">{clock(n.created_at)}</span>
        </>
      }
      end={
        <span className="ngo-actions ngo-notice-acts">
          {href && (
            <Link href={href} className={btnSmall}>
              See it
            </Link>
          )}
          {!n.is_read && (
            <button
              type="button"
              className={btnSmall}
              disabled={busy}
              onClick={onRead}
            >
              Mark read
            </button>
          )}
        </span>
      }
    />
  );
}

/** What the notices on this page are about. */
function Kinds({
  notices,
  total,
  unread,
}: {
  notices: NgoNotification[];
  total: number;
  unread: number;
}) {
  const kinds = new Map<string, number>();
  for (const n of notices)
    kinds.set(
      n.notification_type_display,
      (kinds.get(n.notification_type_display) ?? 0) + 1
    );
  return (
    <Card
      className="ngo-sticky"
      title="What they are about"
      note={
        notices.length < total
          ? `The ${notices.length} on this page, of ${total}`
          : undefined
      }
    >
      <p className="ngo-lead">
        <b>{unread}</b> unread of {total}
      </p>
      <ShareRows
        label="Notices by kind"
        slices={[...kinds.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([label, value], i) => ({
            key: label,
            label,
            value,
            tone: SHARE_TONES[i % SHARE_TONES.length],
          }))}
      />
    </Card>
  );
}
