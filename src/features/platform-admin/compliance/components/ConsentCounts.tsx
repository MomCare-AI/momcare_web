"use client";

import { useState } from "react";
import {
  ArrowLeftRight,
  Building2,
  EyeOff,
  FileDown,
  History,
  ShieldQuestion,
  X,
} from "lucide-react";

import { useConsentCounts } from "@/features/platform-admin/compliance/hooks";
import type { ConsentPurpose } from "@/features/platform-admin/compliance/types";
import { HospitalPicker } from "@/features/platform-admin/components/HospitalPicker";
import {
  DataTable,
  Figures,
  FilterBar,
  LoadError,
  NoChart,
  NoteCard,
  OrgDot,
  Panel,
  Row,
  RowsWait,
  Who,
  type Column,
} from "@/features/platform-admin/ui/parts";
import { AxisBars } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";

const num = (n: number) => n.toLocaleString("en-US");

const share = (p: ConsentPurpose) => {
  const all = p.granted + p.withdrawn;
  return all ? `${Math.round((p.withdrawn / all) * 100)}%` : "—";
};

const columns = (platform: boolean): Column<ConsentPurpose>[] => [
  {
    key: "purpose",
    label: "Use of her data",
    width: "minmax(0, 2.4fr)",
    cell: (p) => (
      <Who
        name={p.label}
        sub={
          p.recorded_before_enrolment !== null
            ? `${num(p.recorded_before_enrolment)} answered before joining a hospital`
            : undefined
        }
      />
    ),
  },
  {
    key: "granted",
    label: "Granted",
    width: "minmax(0, 1fr)",
    end: true,
    cell: (p) => num(p.granted),
  },
  {
    key: "withdrawn",
    label: "Withdrawn",
    width: "minmax(0, 1fr)",
    end: true,
    cell: (p) => num(p.withdrawn),
  },
  {
    key: "share",
    label: platform ? "Withdrawn of all answers" : "Withdrawn share",
    width: "minmax(0, 1.2fr)",
    end: true,
    cell: share,
  },
];

/** Current consent answers by purpose, for the platform or one hospital. Counts only: never whose. */
export function ConsentCounts() {
  const [hospital, setHospital] = useState<{ id: string; name: string } | null>(
    null
  );
  const [choosing, setChoosing] = useState(false);
  const { data, isPending, isError, error, refetch } = useConsentCounts(
    hospital?.id ?? ""
  );
  const purposes = data?.purposes ?? [];
  const granted = purposes.reduce((n, p) => n + p.granted, 0);
  const withdrawn = purposes.reduce((n, p) => n + p.withdrawn, 0);

  return (
    <>
      <PageHeader title="Compliance" />

      <FilterBar>
        <span className="inline-flex items-center gap-3">
          <OrgDot type="hospital" />
          <strong style={{ fontWeight: 500, color: "var(--c-ink)" }}>
            {hospital ? hospital.name : "All hospitals"}
          </strong>
        </span>
        <button
          type="button"
          className="mc-btn-ghost"
          onClick={() => setChoosing((c) => !c)}
        >
          {choosing ? (
            <X size={16} strokeWidth={2} aria-hidden />
          ) : (
            <ArrowLeftRight size={16} strokeWidth={2} aria-hidden />
          )}
          {choosing ? "Cancel" : "Choose one hospital"}
        </button>
        {hospital && (
          <button
            type="button"
            className="mc-btn-ghost"
            onClick={() => setHospital(null)}
          >
            <Building2 size={16} strokeWidth={2} aria-hidden />
            All hospitals
          </button>
        )}
      </FilterBar>

      {choosing && (
        <Panel title="Choose a hospital">
          <HospitalPicker
            onPick={(h) => {
              setHospital(h);
              setChoosing(false);
            }}
          />
        </Panel>
      )}

      <Row>
        <Panel
          title="Current answers"
          sub="The latest answer per woman and purpose. Every change is kept as an event. A woman never asked is not counted: never asked means no."
        >
          {isPending ? (
            <Loader kind="report" label="Counting the answers" />
          ) : isError ? (
            <LoadError
              title="Could not load the consent counts"
              message={error?.message}
              onRetry={() => void refetch()}
            />
          ) : purposes.length === 0 || granted + withdrawn === 0 ? (
            <NoChart>No woman has answered a consent question yet.</NoChart>
          ) : (
            <>
              <Figures
                row
                items={[
                  { label: "granted", value: num(granted) },
                  { label: "withdrawn", value: num(withdrawn) },
                  {
                    label: purposes.length === 1 ? "purpose" : "purposes",
                    value: String(purposes.length),
                  },
                ]}
              />
              <AxisBars
                label="Answers for each use of her data"
                yLabel="Women"
                height={220}
                series={[
                  { key: "granted", label: "Granted", tone: "main" },
                  { key: "withdrawn", label: "Withdrawn", tone: "ink" },
                ]}
                bars={purposes.map((p) => ({
                  key: p.purpose,
                  label: p.label,
                  parts: [
                    { key: "granted", value: p.granted },
                    { key: "withdrawn", value: p.withdrawn },
                  ],
                }))}
              />
            </>
          )}
        </Panel>
        <NoteCard
          title="Counts only"
          items={[
            {
              Icon: EyeOff,
              text: "The console never shows whose consent it is.",
            },
            {
              Icon: FileDown,
              text: "A hospital's administrator exports the per-patient report for their own hospital.",
            },
            {
              Icon: ShieldQuestion,
              text: "A woman never asked is not counted. Never asked means no.",
            },
            {
              Icon: History,
              text: "Every grant and withdrawal is kept as an event.",
            },
          ]}
        />
      </Row>

      {!isError && (
        <Panel title="Each use of her data" count={data?.purposes.length} flush>
          {isPending ? (
            <RowsWait count={4} />
          ) : (
            <DataTable
              label="Consent answers"
              columns={columns(data.scope === "platform")}
              rows={data.purposes}
              keyOf={(p) => p.purpose}
            />
          )}
        </Panel>
      )}
    </>
  );
}
