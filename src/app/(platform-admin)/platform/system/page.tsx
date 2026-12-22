"use client";

import {
  Bell,
  BellRing,
  CircleAlert,
  Cog,
  Database,
  FileScan,
  HardDrive,
  KeyRound,
  Layers,
  ListOrdered,
  MailWarning,
  Server,
  ServerCrash,
  ShieldCheck,
  Sparkles,
  Target,
  type LucideIcon,
} from "lucide-react";

import { fmtDateTime } from "@/features/platform-admin/components/format";
import {
  usePlatformSettings,
  useSystemHealth,
} from "@/features/platform-admin/hooks/usePlatformAdmin";
import type { Heartbeat, SystemHealth } from "@/features/platform-admin/types";
import { Lead } from "@/features/platform-admin/ui/Lead";
import lines from "@/features/platform-admin/ui/lines.module.css";
import {
  Figures,
  LoadError,
  Panel,
  Row,
  RowsWait,
  type DotTone,
} from "@/features/platform-admin/ui/parts";
import { AxisBars } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";

const age = (s: number | null) =>
  s === null
    ? ""
    : s < 90
      ? `${s} s ago`
      : s < 5400
        ? `${Math.round(s / 60)} min ago`
        : `${Math.round(s / 3600)} h ago`;

const heartbeat = (h: Heartbeat) =>
  h.state === "never" || h.state === "not configured"
    ? h.state === "never"
      ? "Never ran"
      : "Not configured"
    : `${h.state === "ok" ? "Running" : "Stale"} · ${age(h.age_seconds)}`;

const beat = (h: Heartbeat): DotTone =>
  h.state === "ok"
    ? "green"
    : h.state === "not configured"
      ? "none"
      : h.state === "never"
        ? "medium"
        : "high";

const onOff = (v: boolean) => (v ? "On" : "Off");

/** One service or setting: its name over what it says. */
function Tile({
  Icon,
  tone,
  label,
  value,
}: {
  Icon: LucideIcon;
  tone: DotTone;
  label: string;
  value: string;
}) {
  return (
    <div className={lines.tile}>
      <span className="mc-dot" data-tone={tone}>
        <Icon size={20} strokeWidth={1.9} aria-hidden />
      </span>
      <span className={lines.label}>{label}</span>
      <span className={lines.value}>{value}</span>
    </div>
  );
}

/** Jobs waiting in each queue, when the queues can be read. */
function Jobs({ queues }: { queues: Record<string, number> }) {
  const list = Object.entries(queues);
  return (
    <Panel title="Jobs waiting">
      <AxisBars
        label="Jobs waiting in each queue"
        yLabel="Jobs"
        height={190}
        series={[{ key: "jobs", label: "Waiting", tone: "main" }]}
        bars={list.map(([name, n]) => ({
          key: name,
          label: name,
          parts: [{ key: "jobs", value: n }],
        }))}
      />
      <p className="mc-hint" style={{ margin: "14px 0 0" }}>
        <span>Queues waiting</span>:{" "}
        {list.map(([name, n]) => `${name} ${n}`).join(" · ")}
      </p>
    </Panel>
  );
}

/** What failed lately, and where errors are kept. */
function Failures({ h }: { h: SystemHealth }) {
  const { emails_failed, ocr_jobs_failed, window_hours } = h.recent_failures;
  return (
    <Panel title={`Failures, last ${window_hours} h`}>
      <Figures
        row
        items={[
          { label: "emails", value: String(emails_failed) },
          { label: "document reads", value: String(ocr_jobs_failed) },
        ]}
      />
      <p className="mc-hint" style={{ margin: 0 }}>
        {h.errors.note}
        {h.errors.sentry_configured
          ? " Error reporting (Sentry) is on."
          : " Error reporting (Sentry) is not set up."}
      </p>
    </Panel>
  );
}

export default function SystemPage() {
  const health = useSystemHealth();
  const h = health.data;
  const ok = h?.status === "ok";
  const settingsPanel = <SettingsPanel />;

  return (
    <>
      <PageHeader title="System" />

      {health.isError &&
        (h ? (
          <div
            className="mc-alert mc-alert-error"
            role="alert"
            style={{ marginBottom: 16 }}
          >
            <CircleAlert size={18} strokeWidth={1.9} aria-hidden />
            {health.error?.message ?? "The health check could not be loaded."}
          </div>
        ) : (
          <Panel title="Health">
            <LoadError
              title="Could not check the system"
              message={health.error?.message}
              onRetry={() => void health.refetch()}
            />
          </Panel>
        ))}

      {!h
        ? !health.isError && (
            <Panel>
              <Loader kind="pulse" label="Checking the system" />
            </Panel>
          )
        : null}

      {h && (
        <>
          <Lead
            Icon={ok ? ShieldCheck : ServerCrash}
            tone={ok ? "ink" : "high"}
            surface={ok ? "leaf" : "soft"}
            title={ok ? "All clear" : "Degraded"}
            sub={`Checked ${fmtDateTime(h.checked_at)}. It checks again every 30 seconds.`}
          />

          <Panel title="Services">
            <div className={lines.tiles}>
              <Tile
                Icon={Database}
                tone={h.database.status === "ok" ? "green" : "high"}
                label="Database"
                value={
                  h.database.status === "ok"
                    ? `Up · ${h.database.latency_ms ?? "?"} ms`
                    : "Down"
                }
              />
              <Tile
                Icon={Layers}
                tone={h.redis === "ok" ? "green" : "none"}
                label="Redis"
                value={h.redis}
              />
              <Tile
                Icon={Cog}
                tone="soft"
                label="Background jobs"
                value={h.background_jobs}
              />
              <Tile
                Icon={Server}
                tone={beat(h.worker)}
                label="Worker"
                value={heartbeat(h.worker)}
              />
              <Tile
                Icon={BellRing}
                tone={beat(h.escalation)}
                label="Alert escalation"
                value={heartbeat(h.escalation)}
              />
              <Tile
                Icon={FileScan}
                tone={beat(h.ocr_worker)}
                label="OCR worker"
                value={heartbeat(h.ocr_worker)}
              />
              {typeof h.queues === "string" && (
                <Tile
                  Icon={ListOrdered}
                  tone="none"
                  label="Queues waiting"
                  value={h.queues}
                />
              )}
              <Tile
                Icon={Sparkles}
                tone={h.ai_provider.configured ? "green" : "none"}
                label="AI provider"
                value={
                  h.ai_provider.configured
                    ? `Configured · last call ${h.ai_provider.last_call}`
                    : "Not configured"
                }
              />
            </div>
          </Panel>
        </>
      )}

      {h ? (
        <Row>
          {typeof h.queues === "string" ? (
            settingsPanel
          ) : (
            <Jobs queues={h.queues} />
          )}
          <Failures h={h} />
        </Row>
      ) : (
        settingsPanel
      )}
      {h && typeof h.queues !== "string" && settingsPanel}
    </>
  );
}

function SettingsPanel() {
  const settings = usePlatformSettings();
  const s = settings.data;
  return (
    <Panel
      title="Settings in force"
      sub="Read only. Each one is an environment variable on the server."
    >
      {settings.isError ? (
        <LoadError
          title="Could not load the settings"
          message={settings.error?.message}
          onRetry={() => void settings.refetch()}
        />
      ) : !s ? (
        <RowsWait count={2} />
      ) : (
        <div className={lines.tiles}>
          <Tile
            Icon={KeyRound}
            tone={s.platform_admin_mfa_required ? "lime" : "none"}
            label="Two-step sign-in required for platform admins"
            value={onOff(s.platform_admin_mfa_required)}
          />
          <Tile
            Icon={s.alert_emails_enabled ? Bell : MailWarning}
            tone={s.alert_emails_enabled ? "lime" : "none"}
            label="Alert emails"
            value={onOff(s.alert_emails_enabled)}
          />
          <Tile
            Icon={ShieldCheck}
            tone={s.strict_onboarding ? "lime" : "none"}
            label="Strict onboarding"
            value={onOff(s.strict_onboarding)}
          />
          <Tile
            Icon={Target}
            tone="soft"
            label="Default confidence threshold"
            value={s.default_confidence_threshold}
          />
          <Tile
            Icon={Cog}
            tone="soft"
            label="Background job mode"
            value={s.background_jobs}
          />
          <Tile
            Icon={HardDrive}
            tone="soft"
            label="Media storage"
            value={s.media_storage}
          />
        </div>
      )}
    </Panel>
  );
}
