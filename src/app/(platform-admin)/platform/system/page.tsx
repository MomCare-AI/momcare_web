"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { fmtDateTime } from "@/features/platform-admin/components/format";
import {
  usePlatformSettings,
  useSystemHealth,
} from "@/features/platform-admin/hooks/usePlatformAdmin";
import type { Heartbeat } from "@/features/platform-admin/types";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { Pair } from "@/shared/ui/Pair";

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

const onOff = (v: boolean) => (v ? "On" : "Off");

export default function SystemPage() {
  const health = useSystemHealth();
  const settings = usePlatformSettings();
  const h = health.data;
  const s = settings.data;

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">System</h1>
          <p className="mc-sub">
            Whether the platform is working, and the switches it is running
            with. Refreshes by itself every 30 seconds.
          </p>
        </div>
      </div>

      {health.isError && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginBottom: 16 }}
        >
          {health.error?.message ?? "The health check could not be loaded."}
        </div>
      )}

      <Card style={{ marginBottom: 16 }}>
        <CardHeader>
          <div className="mc-card-title">Health</div>
          {h && (
            <span
              className={
                h.status === "ok"
                  ? "mc-badge mc-badge-stable"
                  : "mc-badge mc-badge-critical"
              }
            >
              {h.status === "ok" ? "All clear" : "Degraded"}
            </span>
          )}
        </CardHeader>
        <CardBody>
          {!h ? (
            <Skeleton className="h-24 w-full" aria-hidden />
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 16,
              }}
            >
              <Pair
                label="Database"
                value={
                  h.database.status === "ok"
                    ? `Up · ${h.database.latency_ms ?? "?"} ms`
                    : "Down"
                }
              />
              <Pair label="Redis" value={h.redis} />
              <Pair label="Background jobs" value={h.background_jobs} />
              <Pair label="Worker" value={heartbeat(h.worker)} />
              <Pair label="Alert escalation" value={heartbeat(h.escalation)} />
              <Pair label="OCR worker" value={heartbeat(h.ocr_worker)} />
              <Pair
                label="AI provider"
                value={
                  h.ai_provider.configured
                    ? `Configured · last call ${h.ai_provider.last_call}`
                    : "Not configured"
                }
              />
              <Pair
                label="Queues waiting"
                value={
                  typeof h.queues === "string"
                    ? h.queues
                    : Object.entries(h.queues)
                        .map(([name, n]) => `${name} ${n}`)
                        .join(" · ")
                }
              />
              <Pair
                label={`Failures, last ${h.recent_failures.window_hours} h`}
                value={`${h.recent_failures.emails_failed} emails · ${h.recent_failures.ocr_jobs_failed} document reads`}
              />
              <Pair label="Checked" value={fmtDateTime(h.checked_at)} />
            </div>
          )}
          {h && (
            <p className="mc-hint" style={{ marginTop: 14 }}>
              {h.errors.note}
              {h.errors.sentry_configured
                ? " Error reporting (Sentry) is on."
                : " Error reporting (Sentry) is not set up."}
            </p>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <div className="mc-card-title">Settings in force</div>
            <div className="mc-card-sub">
              Read only. Each one is an environment variable on the server.
            </div>
          </div>
        </CardHeader>
        <CardBody>
          {settings.isError ? (
            <div className="mc-alert mc-alert-error" role="alert">
              {settings.error?.message ?? "The settings could not be loaded."}
            </div>
          ) : !s ? (
            <Skeleton className="h-24 w-full" aria-hidden />
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 16,
              }}
            >
              <Pair
                label="Two-step sign-in required for platform admins"
                value={onOff(s.platform_admin_mfa_required)}
              />
              <Pair
                label="Alert emails"
                value={onOff(s.alert_emails_enabled)}
              />
              <Pair
                label="Strict onboarding"
                value={onOff(s.strict_onboarding)}
              />
              <Pair
                label="Default confidence threshold"
                value={s.default_confidence_threshold}
              />
              <Pair label="Background jobs" value={s.background_jobs} />
              <Pair label="Media storage" value={s.media_storage} />
            </div>
          )}
        </CardBody>
      </Card>
    </>
  );
}
