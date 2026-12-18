"use client";

import { useMemo, useState } from "react";

import {
  ErrorNote,
  PageHeader,
  Panel,
  Tabs,
  btnSmall,
  field,
} from "@/features/ngo/components/ui";
import { dayString } from "@/features/ngo/outreach/dates";
import {
  useImpact,
  useProgrammes,
  useReport,
} from "@/features/ngo/outreach/hooks";
import { outreachRepository } from "@/features/ngo/outreach/repository";
import { ReportTree } from "@/features/ngo/outreach/components/ReportTree";
import { SelectField } from "@/shared/ui/SelectField";

type Kind = "activity" | "impact";

const MAX_DAYS = 366;

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

export default function NgoReportsPage() {
  const today = useMemo(() => new Date(), []);
  const [kind, setKind] = useState<Kind>("activity");
  const [from, setFrom] = useState(() => dayString(today, 29));
  const [to, setTo] = useState(() => dayString(today));
  const [programme, setProgramme] = useState("");
  const [downloadError, setDownloadError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const programmes = useProgrammes();

  const span = daysBetween(from, to);
  const problem =
    !from || !to
      ? "Choose both dates."
      : span < 0
        ? "The start date is after the end date."
        : span > MAX_DAYS
          ? "A report covers at most 366 days."
          : null;
  const range = { from, to, programme: kind === "impact" ? programme : "" };
  const ok = problem === null;

  const report = useReport(range, ok && kind === "activity");
  const impact = useImpact(range, ok && kind === "impact");
  const active = kind === "activity" ? report : impact;

  const download = async (job: () => Promise<void>) => {
    setBusy(true);
    setDownloadError(null);
    try {
      await job();
    } catch (e) {
      setDownloadError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Counts only. No name or contact detail appears in any report, and small numbers (1 to 4) are shown as “<5”."
      />

      <Tabs<Kind>
        tabs={[
          { id: "activity", label: "Activity" },
          { id: "impact", label: "Impact (for funders)" },
        ]}
        active={kind}
        onChange={setKind}
      />

      <div className="mt-6">
        <Panel>
          <div className="flex flex-wrap items-end gap-4">
            <label className="text-sm font-medium text-slate-700">
              From
              <input
                type="date"
                value={from}
                max={to || undefined}
                onChange={(e) => setFrom(e.target.value)}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              To
              <input
                type="date"
                value={to}
                min={from || undefined}
                onChange={(e) => setTo(e.target.value)}
                className={`${field} mt-1`}
              />
            </label>
            {kind === "impact" && (
              <label className="text-sm font-medium text-slate-700">
                Program
                <SelectField
                  value={programme}
                  onChange={(e) => setProgramme(e.target.value)}
                  className={`${field} mt-1`}
                >
                  <option value="">Whole organisation</option>
                  {programmes.data?.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </SelectField>
              </label>
            )}
            <div className="ml-auto flex gap-2">
              {kind === "activity" ? (
                <button
                  type="button"
                  className={btnSmall}
                  disabled={!ok || busy}
                  onClick={() =>
                    download(() => outreachRepository.downloadReport(range))
                  }
                >
                  Download CSV
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className={btnSmall}
                    disabled={!ok || busy}
                    onClick={() =>
                      download(() =>
                        outreachRepository.downloadImpact(range, "pdf")
                      )
                    }
                  >
                    Download PDF
                  </button>
                  <button
                    type="button"
                    className={btnSmall}
                    disabled={!ok || busy}
                    onClick={() =>
                      download(() =>
                        outreachRepository.downloadImpact(range, "csv")
                      )
                    }
                  >
                    Download CSV
                  </button>
                </>
              )}
            </div>
          </div>
          {problem && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {problem}
            </p>
          )}
        </Panel>
      </div>

      <ErrorNote error={downloadError ?? (ok ? active.error : null)} />

      <div className="mt-6">
        {ok && active.isLoading && (
          <p className="text-sm text-slate-500">Building the report…</p>
        )}
        {ok && active.data && (
          <>
            <p className="mb-3 text-sm text-slate-500">
              {active.data.period.from} to {active.data.period.to}
            </p>
            <ReportTree report={active.data} />
          </>
        )}
      </div>
    </>
  );
}
