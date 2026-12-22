"use client";

import Link from "next/link";
import {
  Ban,
  KeyRound,
  LockKeyhole,
  LogIn,
  Network,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Smartphone,
  type LucideIcon,
} from "lucide-react";

import { dayLabel } from "@/features/platform-admin/ui/chartData";
import {
  fmtDate,
  fmtDateTime,
} from "@/features/platform-admin/components/format";
import { useSecurityOverview } from "@/features/platform-admin/securitycentre/hooks";
import {
  WATCHED,
  type IpStatus,
  type WatchedKind,
} from "@/features/platform-admin/securitycentre/types";
import {
  KIND_LABEL,
  portal,
  role,
} from "@/features/platform-admin/securitycentre/words";
import lines from "@/features/platform-admin/ui/lines.module.css";
import {
  Counters,
  Figures,
  LoadError,
  NoChart,
  NoteCard,
  Nothing,
  Panel,
  PersonWho,
  Row,
  Stack,
  type DotTone,
} from "@/features/platform-admin/ui/parts";
import { AxisBars } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";

const num = (n: number) => n.toLocaleString("en-US");

const KIND: Record<
  WatchedKind,
  { Icon: LucideIcon; tone: "main" | "ink" | "lime" | "medium" | "soft" }
> = {
  login_failed: { Icon: KeyRound, tone: "main" },
  login_locked_out: { Icon: LockKeyhole, tone: "ink" },
  mfa_failed: { Icon: Smartphone, tone: "lime" },
  refresh_replay: { Icon: RotateCcw, tone: "medium" },
  ip_refused: { Icon: Ban, tone: "soft" },
};

function AllowList({ status }: { status: IpStatus }) {
  const [Icon, tone, word]: [LucideIcon, DotTone, string] = status.break_glass
    ? [ShieldOff, "medium", "Switched off"]
    : status.enforced
      ? [ShieldCheck, "green", "Enforced"]
      : [Network, "none", "Not enforced"];
  return (
    <Panel
      title="Admin network allow-list"
      tools={
        <Link href="/platform/security/ip-rules" className="mc-btn-ghost">
          Manage
        </Link>
      }
    >
      <div className={lines.tile}>
        <span className="mc-dot" data-tone={tone}>
          <Icon size={20} strokeWidth={1.9} aria-hidden />
        </span>
        <span className={lines.value}>{word}</span>
        <span className={lines.label}>
          {status.break_glass
            ? "Switched off by the emergency override: every network is allowed."
            : status.enforced
              ? `Enforced by ${num(status.active_rules)} active ${status.active_rules === 1 ? "rule" : "rules"}.`
              : "No active rule, so there is no restriction."}
        </span>
      </div>
    </Panel>
  );
}

/** The last 30 days of sign-in activity, the accounts most targeted, sessions and the two-factor rollout. */
export function SecurityOverview() {
  const { data, isPending, isError, error, refetch } = useSecurityOverview();

  if (isPending || isError)
    return (
      <>
        <PageHeader title="Security" />
        <Panel>
          {isPending ? (
            <Loader kind="pulse" label="Reading the sign-in log" />
          ) : (
            <LoadError
              title="Could not load the security overview"
              message={error?.message}
              onRetry={() => void refetch()}
            />
          )}
        </Panel>
      </>
    );

  const days = data.failed_sign_ins_per_day;
  const failedDays = days.reduce(
    (n, d) => n + WATCHED.reduce((m, k) => m + d[k], 0),
    0
  );
  const sessions = Object.entries(data.active_sessions);
  const sum = (key: "web" | "mobile" | "total") =>
    sessions.reduce((n, [, s]) => n + s[key], 0);

  return (
    <>
      <PageHeader title="Security" />

      <Counters
        columns={6}
        items={[
          {
            label: "Signed in",
            value: num(data.totals.login_succeeded),
            Icon: LogIn,
            tone: "green",
          },
          ...WATCHED.map((k) => ({
            key: k,
            label: KIND_LABEL[k],
            value: num(data.totals[k]),
            Icon: KIND[k].Icon,
            tone: (data.totals[k] > 0 && k !== "login_failed"
              ? "high"
              : "soft") as DotTone,
          })),
        ]}
      />

      <Row>
        <Panel
          title="Failed sign-ins each day"
          sub={`${fmtDate(data.period.from)} to ${fmtDate(data.period.to)}, UTC days`}
        >
          {failedDays === 0 ? (
            <NoChart>No failed sign-ins in this period.</NoChart>
          ) : (
            <AxisBars
              label="Failed sign-ins each day"
              yLabel="Attempts"
              height={230}
              series={WATCHED.map((k) => ({
                key: k,
                label: KIND_LABEL[k],
                tone: KIND[k].tone,
              }))}
              bars={days.map((d, i) => ({
                key: d.day,
                label:
                  i % Math.max(1, Math.ceil(days.length / 6)) === 0
                    ? dayLabel(d.day)
                    : "",
                title: fmtDate(d.day),
                parts: WATCHED.map((k) => ({ key: k, value: d[k] })),
              }))}
            />
          )}
          <p className="mc-hint" style={{ margin: "14px 0 0" }}>
            Failed attempts at an address that matches no account:{" "}
            {num(data.unknown_address_attempts.events)} (from{" "}
            {num(data.unknown_address_attempts.distinct_addresses)} distinct
            email addresses).
          </p>
        </Panel>
        <Panel
          title="Accounts most targeted"
          sub="Failed sign-ins, lock-outs and wrong two-factor codes, top 10."
          flush
        >
          {data.most_targeted_accounts.length === 0 ? (
            <Nothing
              Icon={ShieldCheck}
              title="None"
              text="No account had a failed sign-in in this period."
            />
          ) : (
            <ul className={lines.lines} aria-label="Accounts most targeted">
              {data.most_targeted_accounts.map((a) => (
                <li key={a.user_id}>
                  <div className={lines.text}>
                    <PersonWho
                      id={a.user_id}
                      size={40}
                      name={
                        <span className="inline-flex flex-wrap items-center gap-2">
                          {a.name || "Unnamed account"}
                          {!a.is_active && (
                            <span className="mc-badge mc-badge-neutral">
                              Inactive
                            </span>
                          )}
                        </span>
                      }
                      sub={[
                        role(a.role).replace(/s$/, ""),
                        a.organization_name ?? a.ngo_name,
                        a.last_failed_at
                          ? `Last ${fmtDateTime(a.last_failed_at)}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    />
                  </div>
                  <span className="mc-badge mc-badge-medium">
                    {num(a.failed_sign_ins)} failed
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </Row>

      <Row split="three">
        <Panel title="Active sessions" flush>
          <div style={{ padding: "0 24px 6px" }}>
            <Figures
              row
              items={[
                { label: "signed in now", value: num(sum("total")) },
                { label: "on the web", value: num(sum("web")) },
                { label: "on a phone", value: num(sum("mobile")) },
              ]}
            />
          </div>
          {sessions.length === 0 ? (
            <Nothing
              Icon={LogIn}
              title="No active sessions"
              text="Nobody is signed in."
            />
          ) : (
            <ul className={lines.lines} aria-label="Sessions by portal">
              {sessions.map(([p, s]) => (
                <li key={p}>
                  <div className={lines.text}>
                    <p className={lines.name}>{portal(p)}</p>
                    <p className={lines.about}>
                      {num(s.web)} on the web · {num(s.mobile)} on a phone
                    </p>
                  </div>
                  <b className="mc-kpi-number" style={{ fontWeight: 600 }}>
                    {num(s.total)}
                  </b>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Two-factor sign-in"
          sub={
            data.mfa.platform_admin_mfa_required
              ? "Required for platform admins."
              : "Optional for everyone, including platform admins."
          }
          flush
        >
          <ul className={lines.lines} aria-label="Two-factor by role">
            {data.mfa.by_role.map((r) => (
              <li key={r.role}>
                <div className={lines.text}>
                  <p className={lines.name}>{role(r.role)}</p>
                  <p className={lines.about}>
                    {r.enrolment_open
                      ? "Can switch it on"
                      : "Cannot switch it on yet"}
                  </p>
                </div>
                <b className="mc-kpi-number" style={{ fontWeight: 600 }}>
                  {num(r.enrolled)} of {num(r.active_accounts)}
                </b>
              </li>
            ))}
          </ul>
        </Panel>

        <Stack>
          <AllowList status={data.ip_allowlist} />
          <NoteCard
            title="What this shows"
            items={[
              ...data.notes.map((text) => ({ Icon: ShieldAlert, text })),
              {
                Icon: ShieldCheck,
                text: `Generated ${fmtDateTime(data.generated_at)}.`,
              },
            ]}
          />
        </Stack>
      </Row>
    </>
  );
}
