"use client";

import {
  Activity,
  BellRing,
  Building2,
  HeartHandshake,
  HeartPulse,
  Inbox,
  LifeBuoy,
  Power,
  TriangleAlert,
  Users,
} from "lucide-react";

import { ActivityRow } from "@/features/platform-admin/components/ActivityRow";
import {
  GrowthPanel,
  RolesPanel,
  StandingPanel,
} from "@/features/platform-admin/components/OverviewCharts";
import { OrgRowItem } from "@/features/platform-admin/components/OrgRowItem";
import { num } from "@/features/platform-admin/components/format";
import { useSupportUnread } from "@/features/platform-admin/desk/hooks";
import { useOverview } from "@/features/platform-admin/hooks/usePlatformAdmin";
import {
  Counters,
  LoadError,
  Nothing,
  OpenAll,
  Panel,
  Row,
} from "@/features/platform-admin/ui/parts";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";

export default function PlatformOverviewPage() {
  const overview = useOverview();
  const { data, isPending, error } = overview;
  // The same count as the menu's badge, so it costs no request of its own.
  const support = useSupportUnread();
  const show = (value: number | undefined) =>
    value === undefined ? (isPending ? undefined : "—") : num(value);

  return (
    <>
      <PageHeader title="Platform overview" />

      <Counters
        columns={5}
        items={[
          {
            label: "Applications waiting",
            value: show(
              data && data.pending_applications + data.pending_ngo_applications
            ),
            Icon: Inbox,
            href: "/platform/applications?status=pending",
            selected: true,
          },
          {
            label: "Deactivation requests",
            value: show(data?.pending_deactivation_requests),
            Icon: Power,
            tone: "ink",
            href: "/platform/deactivation-requests",
          },
          {
            label: "Support unread",
            value: support.isPending
              ? undefined
              : support.data === undefined
                ? "—"
                : num(support.data),
            Icon: LifeBuoy,
            tone: "lime",
            href: "/platform/support",
          },
          {
            label: "Hospitals approved",
            value: show(data?.hospitals.approved),
            Icon: Building2,
            tone: "main",
            href: "/platform/organizations",
          },
          {
            label: "NGOs verified",
            value: show(data?.ngos.verified),
            Icon: HeartHandshake,
            tone: "lime",
            href: "/platform/applications?type=ngo&status=approved",
          },
          {
            label: "Active accounts",
            value: show(data?.accounts.active),
            Icon: Users,
            tone: "soft",
            href: "/platform/users",
          },
          {
            label: "Active patients",
            value: show(data?.activity.active_patients),
            Icon: HeartPulse,
            tone: "green",
          },
          {
            label: "Readings today",
            value: show(data?.activity.readings_today),
            Icon: Activity,
            tone: "main",
          },
          {
            label: "Alerts today",
            value: show(data?.activity.alerts_today),
            Icon: BellRing,
            tone: "medium",
          },
          {
            label: "Open alerts",
            value: show(data?.activity.open_alerts),
            Icon: TriangleAlert,
            tone: "high",
          },
        ]}
      />

      {isPending ? (
        <Panel>
          <Loader kind="report" label="Counting the platform" />
        </Panel>
      ) : !data ? (
        <Panel>
          <div role="alert">
            <LoadError
              title="The overview could not be loaded"
              message={error?.message}
              onRetry={() => void overview.refetch()}
            />
          </div>
        </Panel>
      ) : (
        <>
          <Row>
            <GrowthPanel growth={data.growth} />
            <StandingPanel data={data} />
          </Row>

          <Row split="three">
            <Panel
              title="Recent applications"
              tools={
                <OpenAll
                  href="/platform/applications"
                  label="View all applications"
                />
              }
            >
              {data.recent_applications.length > 0 ? (
                <ul className="mc-feed">
                  {data.recent_applications.map((r) => (
                    <li key={r.key}>
                      <OrgRowItem row={r} />
                    </li>
                  ))}
                </ul>
              ) : (
                <Nothing
                  Icon={Inbox}
                  title="No applications yet"
                  text="Hospitals and NGOs that apply will be listed here."
                />
              )}
            </Panel>

            <Panel
              title="Recent activity"
              tools={
                <OpenAll href="/platform/activity" label="View all activity" />
              }
            >
              {data.recent_activity.length > 0 ? (
                <ul className="mc-feed">
                  {data.recent_activity.map((e) => (
                    <li key={e.id}>
                      <ActivityRow event={e} />
                    </li>
                  ))}
                </ul>
              ) : (
                <Nothing
                  Icon={Activity}
                  title="No activity yet"
                  text="Approvals, rejections and suspensions will appear here."
                />
              )}
            </Panel>

            <RolesPanel accounts={data.accounts} />
          </Row>
        </>
      )}

      <p className="mc-hint">
        Counts only; no patient information is shown here.
        {data && <> &ldquo;Today&rdquo; means the {data.day_boundary} day.</>}
      </p>
    </>
  );
}
