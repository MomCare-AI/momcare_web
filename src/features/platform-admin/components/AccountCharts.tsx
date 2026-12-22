"use client";

import { AxisBars, ShareRows, type ChartTone } from "@/shared/ui/charts";

import type { Account } from "../types";
import { partial, ranked } from "../ui/chartData";
import { lastSeenBars } from "../ui/lastSeen";
import { Figures, Panel, Row } from "../ui/parts";
import { roleLabel } from "../ui/roles";
import { num } from "./format";

const TONES: ChartTone[] = ["main", "lime", "ink", "soft", "green", "none"];

/** The listed accounts: when they last signed in, and what people do. */
export function AccountCharts({
  rows,
  total,
  readAt,
  role,
  onRole,
}: {
  rows: Account[];
  total: number;
  /** When the list was read: "today" is counted back from it. */
  readAt: number;
  role: string;
  onRole: (role: string) => void;
}) {
  const never = rows.filter((a) => !a.last_login).length;
  const off = rows.filter((a) => !a.is_active).length;
  const roles = ranked(rows, (a) => a.role_code || "none", TONES.length);

  return (
    <Row>
      <Panel title="Last sign-in" sub={partial(rows.length, total)}>
        <div className="mc-chart-split">
          <Figures
            items={[
              {
                label: total === 1 ? "account" : "accounts",
                value: num(total),
              },
              { label: "never signed in", value: num(never) },
              { label: "suspended", value: num(off) },
            ]}
          />
          <AxisBars
            label="Accounts by their last sign-in"
            yLabel="Accounts"
            height={196}
            series={[
              { key: "open", label: "Can sign in", tone: "main" },
              { key: "off", label: "Cannot", tone: "ink" },
            ]}
            bars={lastSeenBars(rows, readAt)}
          />
        </div>
      </Panel>
      <Panel title="Roles" sub={partial(rows.length, total)}>
        <ShareRows
          label="Accounts by role"
          slices={roles.map((r, i) => ({
            key: r.key,
            label: roleLabel(r.key),
            value: r.value,
            tone: TONES[i],
          }))}
          picked={role || null}
          onPick={(key) => onRole(key === role || key === "none" ? "" : key)}
        />
      </Panel>
    </Row>
  );
}
