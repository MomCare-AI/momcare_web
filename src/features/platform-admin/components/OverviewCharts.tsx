"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { AxisBars, RankBars, ShareRows, type Slice } from "@/shared/ui/charts";

import type { Overview } from "../types";
import { thinLabels } from "../ui/chartData";
import { Figures, NoChart, Panel, Segments } from "../ui/parts";
import { roleLabel } from "../ui/roles";
import { num } from "./format";

const monthWords = (key: string, long?: boolean) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1))
    .toLocaleDateString("en-GB", {
      month: long ? "long" : "short",
      ...(long ? { year: "numeric" as const } : {}),
      timeZone: "UTC",
    })
    .replace(/Sept\b/, "Sep");
};

const MONTHS = [
  { value: "6", label: "6 months" },
  { value: "12", label: "12 months" },
] as const;

/** Hospitals that signed up each month, and how many of those are approved now. */
export function GrowthPanel({ growth }: { growth: Overview["growth"] }) {
  const [range, setRange] = useState<"6" | "12">("12");
  const shown = growth.slice(-Number(range));
  const registered = shown.reduce((n, g) => n + g.hospitals_registered, 0);
  const approved = shown.reduce((n, g) => n + g.now_approved, 0);

  return (
    <Panel
      title={`Hospitals registered, last ${range} months`}
      tools={
        <Segments
          label="Time range"
          options={[...MONTHS]}
          value={range}
          onChange={setRange}
        />
      }
    >
      <div className="mc-chart-split">
        <Figures
          items={[
            { label: "registered", value: num(registered) },
            { label: "of them approved now", value: num(approved) },
            {
              label: "registered this month",
              value: num(shown.at(-1)?.hospitals_registered ?? 0),
            },
          ]}
        />
        {registered === 0 ? (
          <NoChart>No hospital registered in these months.</NoChart>
        ) : (
          <AxisBars
            key={range}
            label="Hospitals registered each month"
            yLabel="Hospitals, by where they stand now"
            xLabel="Month they registered"
            height={236}
            series={[
              { key: "approved", label: "Approved", tone: "main" },
              { key: "other", label: "Not approved", tone: "lime" },
            ]}
            bars={thinLabels(
              shown.map((g) => ({
                key: g.month,
                label: monthWords(g.month),
                title: monthWords(g.month, true),
                parts: [
                  { key: "approved", value: g.now_approved },
                  {
                    key: "other",
                    value: Math.max(0, g.hospitals_registered - g.now_approved),
                  },
                ],
              })),
              12
            )}
          />
        )}
      </div>
    </Panel>
  );
}

type Kind = "hospital" | "ngo";

/** Every organization by where it stands. */
export function StandingPanel({ data }: { data: Overview }) {
  const [kind, setKind] = useState<Kind>("hospital");
  const { hospitals: h, ngos: n } = data;
  const slices: Slice[] =
    kind === "hospital"
      ? [
          { key: "a", label: "Approved", value: h.approved, tone: "main" },
          { key: "p", label: "Waiting", value: h.pending, tone: "lime" },
          { key: "s", label: "Suspended", value: h.suspended, tone: "ink" },
          { key: "r", label: "Rejected", value: h.rejected, tone: "none" },
        ]
      : [
          { key: "v", label: "Verified", value: n.verified, tone: "main" },
          { key: "u", label: "In review", value: n.under_review, tone: "soft" },
          { key: "p", label: "Waiting", value: n.pending, tone: "lime" },
          { key: "s", label: "Suspended", value: n.suspended, tone: "ink" },
          { key: "r", label: "Rejected", value: n.rejected, tone: "none" },
        ];
  const total = kind === "hospital" ? h.total : n.total;

  return (
    <Panel
      title="Organizations"
      tools={
        <Segments
          label="Kind of organization"
          options={[
            { value: "hospital", label: "Hospitals" },
            { value: "ngo", label: "NGOs" },
          ]}
          value={kind}
          onChange={setKind}
        />
      }
    >
      <p className="mc-chart-lead">
        <b>{num(total)}</b>{" "}
        {kind === "hospital"
          ? `applied so far, ${num(h.deactivated)} deactivated`
          : "applied so far"}
      </p>
      <ShareRows
        key={kind}
        label={kind === "hospital" ? "Hospitals by status" : "NGOs by status"}
        slices={slices}
      />
      <Link
        href={`/platform/applications?type=${kind}`}
        className="mc-chart-link"
      >
        {kind === "hospital" ? "Open hospitals" : "Open NGOs"}
        <ArrowRight size={17} strokeWidth={2} aria-hidden />
      </Link>
    </Panel>
  );
}

/** Active accounts by what the person does. */
export function RolesPanel({ accounts }: { accounts: Overview["accounts"] }) {
  const [side, setSide] = useState<"all" | "team">("all");
  const rows = Object.entries(accounts.active_by_role)
    .filter(
      ([role, value]) =>
        value > 0 &&
        (side === "all" || !["patient", "family_member"].includes(role))
    )
    .map(([role, value]) => ({ key: role, label: roleLabel(role), value }))
    .sort((a, b) => b.value - a.value);

  return (
    <Panel
      title="Active accounts"
      tools={
        <Segments
          label="Which accounts"
          options={[
            { value: "all", label: "All" },
            { value: "team", label: "Staff" },
          ]}
          value={side}
          onChange={setSide}
        />
      }
    >
      <p className="mc-chart-lead">
        <b>{num(rows.reduce((n, r) => n + r.value, 0))}</b>{" "}
        {side === "all"
          ? `active of ${num(accounts.total)} accounts`
          : "staff accounts are active"}
      </p>
      {rows.length === 0 ? (
        <NoChart>No active account of this kind.</NoChart>
      ) : (
        <RankBars key={side} items={rows.slice(0, 5)} format={num} />
      )}
      <Link
        href="/platform/users"
        className="mc-chart-link"
        style={{ marginTop: 22 }}
      >
        Open accounts
        <ArrowRight size={17} strokeWidth={2} aria-hidden />
      </Link>
    </Panel>
  );
}
