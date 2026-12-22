"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  Info,
  Megaphone,
  MonitorSmartphone,
  Pencil,
  Plus,
  TriangleAlert,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { AnnouncementForm } from "@/features/platform-admin/announcements/components/AnnouncementForm";
import { useAnnouncements } from "@/features/platform-admin/announcements/hooks";
import {
  PORTALS,
  type Announcement,
  type AnnouncementStatus,
  type Severity,
} from "@/features/platform-admin/announcements/types";
import {
  STATUS_BADGE,
  audienceWords,
  severityWords,
} from "@/features/platform-admin/announcements/words";
import { Pager } from "@/features/platform-admin/components/Pager";
import { fmtDateTime } from "@/features/platform-admin/components/format";
import { partial, ranked } from "@/features/platform-admin/ui/chartData";
import {
  DataTable,
  LoadError,
  NoChart,
  NoteCard,
  Nothing,
  Panel,
  Row,
  RowsWait,
  Segments,
  Who,
  type Column,
  type DotTone,
} from "@/features/platform-admin/ui/parts";
import { PageHeader } from "@/shared/ui/PageHeader";
import { RankBars } from "@/shared/ui/charts";

type Filter = "" | AnnouncementStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "published", label: "Published" },
  { value: "withdrawn", label: "Withdrawn" },
];

const LOOK: Record<Severity, { Icon: LucideIcon; tone: DotTone }> = {
  info: { Icon: Info, tone: "main" },
  warning: { Icon: TriangleAlert, tone: "medium" },
  maintenance: { Icon: Wrench, tone: "ink" },
};

const COLUMNS: Column<Announcement>[] = [
  {
    key: "title",
    label: "Announcement",
    width: "minmax(0, 2fr)",
    cell: (a) => {
      const { Icon, tone } = LOOK[a.severity];
      return (
        <Who
          picture={
            <span className="mc-dot" data-tone={tone}>
              <Icon size={20} strokeWidth={1.9} aria-hidden />
            </span>
          }
          name={a.title}
          sub={severityWords(a.severity)}
        />
      );
    },
  },
  {
    key: "who",
    label: "Who sees it",
    width: "minmax(0, 1.4fr)",
    full: true,
    cell: (a) => audienceWords(a),
  },
  {
    key: "when",
    label: "When",
    width: "minmax(0, 1.3fr)",
    full: true,
    cell: (a) => (
      <>
        {a.published_at
          ? `Published ${fmtDateTime(a.published_at)}`
          : `Written ${fmtDateTime(a.created_at)}`}
        {a.ends_at && (
          <span style={{ display: "block", color: "var(--c-faint)" }}>
            Ends {fmtDateTime(a.ends_at)}
          </span>
        )}
      </>
    ),
  },
  {
    key: "step",
    label: "Step",
    width: "110px",
    cell: (a) => (
      <span className={STATUS_BADGE[a.status]}>{a.status_display}</span>
    ),
  },
];

/** How many of the listed announcements each app or portal shows. */
const places = (rows: Announcement[]) =>
  ranked(
    rows.flatMap((a) => a.audience_portals),
    (portal) => PORTALS.find((p) => p.value === portal)?.label ?? portal
  );

export default function AnnouncementsPage() {
  const router = useRouter();
  const [status, setStatus] = useState<Filter>("");
  const [page, setPage] = useState(1);
  const [writing, setWriting] = useState(false);
  const { data, isPending, isError, error, isPlaceholderData, refetch } =
    useAnnouncements(status, page);

  return (
    <>
      <PageHeader title="Announcements" />

      <Row split="even">
        <Panel
          title="Where they show"
          sub={
            data && data.results.length > 0
              ? partial(data.results.length, data.count)
              : undefined
          }
        >
          {isPending ? (
            <RowsWait count={3} />
          ) : isError ? (
            <NoChart>Not counted, because the list did not load.</NoChart>
          ) : data.results.length === 0 ? (
            <NoChart>Nothing is shown anywhere yet.</NoChart>
          ) : (
            <RankBars items={places(data.results)} />
          )}
        </Panel>
        <NoteCard
          title="How a notice works"
          items={[
            {
              Icon: MonitorSmartphone,
              text: "It shows in the portals and apps you choose, when a person opens them. Nobody gets a separate message.",
            },
            {
              Icon: Pencil,
              text: "A draft can be changed until you publish it.",
            },
            {
              Icon: CalendarClock,
              text: "It stays until its end time, or until you withdraw it.",
            },
          ]}
        />
      </Row>

      <Panel
        title="Notices"
        count={data?.count}
        flush
        tools={
          <>
            <Segments
              label="Step"
              options={FILTERS}
              value={status}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
            />
            <button
              type="button"
              className="mc-btn"
              onClick={() => setWriting(true)}
            >
              <Plus size={17} strokeWidth={2.2} aria-hidden />
              New announcement
            </button>
          </>
        }
      >
        {isPending ? (
          <RowsWait count={3} />
        ) : isError ? (
          <LoadError
            title="Could not load the announcements"
            message={error?.message}
            onRetry={() => void refetch()}
          />
        ) : data.results.length === 0 ? (
          <Nothing
            Icon={Megaphone}
            title="No announcements here"
            text="Write one to tell people about something coming up."
          />
        ) : (
          <DataTable
            label="Announcements"
            columns={COLUMNS}
            rows={data.results}
            keyOf={(a) => a.id}
            hrefOf={(a) => `/platform/announcements/${a.id}`}
            nameOf={(a) => a.title}
            busy={isPlaceholderData}
          />
        )}
      </Panel>
      {data && (
        <Pager
          page={data.page}
          totalPages={data.total_pages}
          count={data.count}
          onPage={setPage}
          busy={isPlaceholderData}
        />
      )}

      {writing && (
        <AnnouncementForm
          onClose={() => setWriting(false)}
          onSaved={(a) => router.push(`/platform/announcements/${a.id}`)}
        />
      )}
    </>
  );
}
