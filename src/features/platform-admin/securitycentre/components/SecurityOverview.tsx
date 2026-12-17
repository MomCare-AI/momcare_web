"use client";

import Link from "next/link";

import { fmtDateTime } from "@/features/platform-admin/components/format";
import { SecurityTabs } from "@/features/platform-admin/securitycentre/components/SecurityTabs";
import { useSecurityOverview } from "@/features/platform-admin/securitycentre/hooks";
import { WATCHED } from "@/features/platform-admin/securitycentre/types";
import {
  KIND_LABEL,
  portal,
  role,
} from "@/features/platform-admin/securitycentre/words";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

const num = (n: number) => n.toLocaleString("en-US");

function Tile({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "bad";
}) {
  return (
    <div
      style={{
        border: "1px solid var(--c-border, #e2e8f0)",
        borderRadius: 12,
        padding: "12px 14px",
        flex: "1 1 150px",
        minWidth: 150,
      }}
    >
      <div className="mc-hint" style={{ margin: 0 }}>
        {label}
      </div>
      <div
        style={{
          fontSize: 22,
          fontWeight: 700,
          marginTop: 2,
          color: tone === "bad" && value > 0 ? "#b42318" : undefined,
        }}
      >
        {num(value)}
      </div>
    </div>
  );
}

/** The last 30 days of sign-in activity, the accounts most targeted, sessions and the two-factor rollout. */
export function SecurityOverview() {
  const { data, isPending, isError, error } = useSecurityOverview();

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Security</h1>
          <p className="mc-sub">
            What the sign-in log shows for the last 30 days. Accounts appear by
            name, role and organisation, never an email address, and a network
            only as a prefix.
          </p>
        </div>
      </div>
      <SecurityTabs />

      {isPending ? (
        <div className="mc-rows">
          <RowSkeleton count={5} variant="plain" />
        </div>
      ) : isError ? (
        <EmptyState
          title="Could not load the security overview"
          text={error?.message ?? "Try again in a moment."}
        />
      ) : (
        <>
          <div
            style={{
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 18,
            }}
          >
            <Tile label="Signed in" value={data.totals.login_succeeded} />
            {WATCHED.map((k) => (
              <Tile
                key={k}
                label={KIND_LABEL[k]}
                value={data.totals[k]}
                tone={k === "login_failed" ? undefined : "bad"}
              />
            ))}
          </div>

          <Card style={{ marginBottom: 18 }}>
            <CardHeader>
              <div>
                <h2 className="mc-card-title">Failed sign-ins each day</h2>
                <p className="mc-card-sub">
                  {data.period.from} to {data.period.to} (UTC days)
                </p>
              </div>
            </CardHeader>
            <CardBody>
              <DayBars days={data.failed_sign_ins_per_day} />
            </CardBody>
          </Card>

          <Card style={{ marginBottom: 18 }}>
            <CardHeader>
              <div>
                <h2 className="mc-card-title">Accounts most targeted</h2>
                <p className="mc-card-sub">
                  Failed sign-ins, lock-outs and wrong two-factor codes, top 10.
                </p>
              </div>
            </CardHeader>
            {data.most_targeted_accounts.length === 0 ? (
              <CardBody>
                <EmptyState
                  title="None"
                  text="No account had a failed sign-in in this period."
                />
              </CardBody>
            ) : (
              <div className="mc-rows">
                {data.most_targeted_accounts.map((a) => (
                  <div key={a.user_id} className="mc-row">
                    <div className="mc-row-main">
                      <div
                        className="mc-row-title"
                        style={{
                          display: "flex",
                          gap: 10,
                          alignItems: "center",
                          flexWrap: "wrap",
                        }}
                      >
                        {a.name || "Unnamed account"}
                        {!a.is_active && (
                          <span className="mc-badge mc-badge-neutral">
                            Inactive
                          </span>
                        )}
                      </div>
                      <div className="mc-row-meta">
                        {[
                          role(a.role).replace(/s$/, ""),
                          a.organization_name ?? a.ngo_name,
                          a.last_failed_at
                            ? `Last ${fmtDateTime(a.last_failed_at)}`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                    <strong>{num(a.failed_sign_ins)} failed</strong>
                  </div>
                ))}
              </div>
            )}
            <CardBody>
              <p className="mc-hint" style={{ margin: 0 }}>
                Failed attempts at an address that matches no account:{" "}
                {num(data.unknown_address_attempts.events)} (from{" "}
                {num(data.unknown_address_attempts.distinct_addresses)} distinct
                email addresses).
              </p>
            </CardBody>
          </Card>

          <div
            className="mc-grid-even"
            style={{ marginBottom: 18, alignItems: "start" }}
          >
            <Card>
              <CardHeader>
                <h2 className="mc-card-title">Active sessions</h2>
              </CardHeader>
              {Object.keys(data.active_sessions).length === 0 ? (
                <CardBody>
                  <EmptyState
                    title="No active sessions"
                    text="Nobody is signed in."
                  />
                </CardBody>
              ) : (
                <div className="mc-rows">
                  {Object.entries(data.active_sessions).map(([p, s]) => (
                    <div key={p} className="mc-row">
                      <div className="mc-row-main">
                        <div className="mc-row-title">{portal(p)}</div>
                        <div className="mc-row-meta">
                          {num(s.web)} on the web · {num(s.mobile)} on a phone
                        </div>
                      </div>
                      <strong>{num(s.total)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <h2 className="mc-card-title">Two-factor sign-in</h2>
                  <p className="mc-card-sub">
                    {data.mfa.platform_admin_mfa_required
                      ? "Required for platform admins."
                      : "Optional for everyone, including platform admins."}
                  </p>
                </div>
              </CardHeader>
              <div className="mc-rows">
                {data.mfa.by_role.map((r) => (
                  <div key={r.role} className="mc-row">
                    <div className="mc-row-main">
                      <div className="mc-row-title">{role(r.role)}</div>
                      <div className="mc-row-meta">
                        {r.enrolment_open
                          ? "Can switch it on"
                          : "Cannot switch it on yet"}
                      </div>
                    </div>
                    <strong>
                      {num(r.enrolled)} of {num(r.active_accounts)}
                    </strong>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div>
                <h2 className="mc-card-title">Admin network allow-list</h2>
                <p className="mc-card-sub">
                  {data.ip_allowlist.break_glass
                    ? "Switched off by the emergency override: every network is allowed."
                    : data.ip_allowlist.enforced
                      ? `Enforced by ${num(data.ip_allowlist.active_rules)} active ${data.ip_allowlist.active_rules === 1 ? "rule" : "rules"}.`
                      : "No active rule, so there is no restriction."}
                </p>
              </div>
              <Link href="/platform/security/ip-rules" className="mc-link">
                Manage
              </Link>
            </CardHeader>
          </Card>

          <ul className="mc-hint" style={{ marginTop: 14, paddingLeft: 18 }}>
            {data.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
            <li>Generated {fmtDateTime(data.generated_at)}.</li>
          </ul>
        </>
      )}
    </>
  );
}

function DayBars({
  days,
}: {
  days: {
    day: string;
    login_failed: number;
    login_locked_out: number;
    mfa_failed: number;
    refresh_replay: number;
    ip_refused: number;
  }[];
}) {
  const total = (d: (typeof days)[number]) =>
    d.login_failed +
    d.login_locked_out +
    d.mfa_failed +
    d.refresh_replay +
    d.ip_refused;
  const max = Math.max(1, ...days.map(total));
  if (days.every((d) => total(d) === 0)) {
    return (
      <p className="mc-hint" style={{ margin: 0 }}>
        No failed sign-ins in this period.
      </p>
    );
  }
  return (
    <div
      role="img"
      aria-label="Failed sign-ins each day"
      style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 90 }}
    >
      {days.map((d) => (
        <div
          key={d.day}
          title={`${d.day}: ${total(d)} failed (${d.login_failed} wrong passwords, ${d.login_locked_out} lock-outs, ${d.mfa_failed} wrong codes)`}
          style={{
            flex: 1,
            minHeight: 2,
            height: `${Math.max(2, (total(d) / max) * 100)}%`,
            background:
              total(d) > 0
                ? "var(--c-teal, #0f766e)"
                : "var(--c-border, #e2e8f0)",
            borderRadius: 2,
          }}
        />
      ))}
    </div>
  );
}
