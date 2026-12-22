"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  CalendarHeart,
  CircleCheck,
  FileText,
  Hourglass,
  Lightbulb,
  Mail,
  PencilLine,
  Phone,
  Send,
  ShieldCheck,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import { num } from "@/features/platform-admin/components/format";
import s from "@/features/platform-admin/content/components/content.module.css";
import { useContentKinds } from "@/features/platform-admin/content/hooks";
import type {
  ContentKind,
  VersionStatus,
} from "@/features/platform-admin/content/types";
import {
  Counters,
  LoadError,
  NoChart,
  NoteCard,
  Panel,
  Row,
  type DotTone,
} from "@/features/platform-admin/ui/parts";
import { AxisBars } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";

/** The kinds the server has today; one it adds later gets a plain page icon. */
const LOOK: Record<string, { Icon: LucideIcon; tone: DotTone }> = {
  email_template: { Icon: Mail, tone: "main" },
  tip: { Icon: Lightbulb, tone: "lime" },
  weekly_content: { Icon: CalendarHeart, tone: "green" },
  consent_text: { Icon: ShieldCheck, tone: "ink" },
  danger_sign: { Icon: TriangleAlert, tone: "high" },
  crisis_helpline: { Icon: Phone, tone: "lime" },
};

const progressOf = ({ versions: v }: ContentKind) =>
  [
    v.published > 0 ? `${v.published} live` : null,
    v.submitted > 0 ? `${v.submitted} awaiting approval` : null,
    v.approved > 0 ? `${v.approved} approved, not yet published` : null,
    v.draft > 0 ? `${v.draft} ${v.draft === 1 ? "draft" : "drafts"}` : null,
  ]
    .filter(Boolean)
    .join(" · ") || "Nothing changed yet";

export default function ContentPage() {
  const { data, isPending, isError, error, refetch } = useContentKinds();
  const kinds = data?.results ?? [];
  const sum = (step: VersionStatus) =>
    data && num(kinds.reduce((n, k) => n + k.versions[step], 0));
  const bars = kinds.map((k) => ({
    key: k.type,
    label: k.label,
    parts: [
      { key: "live", value: k.versions.published },
      { key: "waiting", value: k.versions.submitted + k.versions.approved },
      { key: "draft", value: k.versions.draft },
    ],
  }));
  const any = bars.some((b) => b.parts.some((p) => p.value > 0));

  return (
    <>
      <PageHeader title="Content" />

      {!isError && (
        <Counters
          columns={4}
          items={[
            {
              label: "Awaiting approval",
              value: sum("submitted"),
              Icon: Hourglass,
              tone: "lime",
              selected: true,
            },
            {
              label: "Approved, not published",
              value: sum("approved"),
              Icon: Send,
              tone: "ink",
            },
            {
              label: "Drafts",
              value: sum("draft"),
              Icon: PencilLine,
              tone: "soft",
            },
            {
              label: "Live versions",
              value: sum("published"),
              Icon: CircleCheck,
              tone: "green",
            },
          ]}
        />
      )}

      {isPending ? (
        <Panel>
          <Loader label="Opening the content" />
        </Panel>
      ) : isError ? (
        <Panel>
          <LoadError
            title="Could not load the content kinds"
            message={error.message}
            onRetry={() => void refetch()}
          />
        </Panel>
      ) : (
        <>
          <ul className={s.kinds}>
            {kinds.map((k) => {
              const { Icon, tone } = LOOK[k.type] ?? {
                Icon: FileText,
                tone: "soft",
              };
              return (
                <li key={k.type}>
                  <Link
                    href={`/platform/content/${k.type}`}
                    className={s.kind}
                    aria-label={k.label}
                  >
                    <span className={s.kindTop}>
                      <span className="mc-dot" data-tone={tone}>
                        <Icon size={24} strokeWidth={1.8} aria-hidden />
                      </span>
                      <ArrowUpRight size={20} strokeWidth={1.9} aria-hidden />
                    </span>
                    <span className={s.kindName}>{k.label}</span>
                    <span className={s.kindText}>{k.description}</span>
                    <span className={s.kindState}>{progressOf(k)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <Row>
            <Panel title="Versions written, by kind">
              {any ? (
                <AxisBars
                  label="Versions of each kind of content"
                  yLabel="Versions"
                  height={210}
                  series={[
                    { key: "live", label: "Live", tone: "main" },
                    { key: "waiting", label: "Waiting", tone: "lime" },
                    { key: "draft", label: "Drafts", tone: "soft" },
                  ]}
                  bars={bars}
                />
              ) : (
                <NoChart>
                  Nothing has been written yet. The built-in text is shown
                  everywhere.
                </NoChart>
              )}
            </Panel>
            <NoteCard
              title="How a change goes live"
              items={[
                {
                  Icon: PencilLine,
                  text: "Somebody writes a new version and submits it.",
                },
                {
                  Icon: CircleCheck,
                  text: "It is approved, then published.",
                },
                {
                  Icon: ShieldCheck,
                  text: "The built-in text always stays. A published version only replaces it while it passes its checks.",
                },
              ]}
            />
          </Row>
        </>
      )}
    </>
  );
}
