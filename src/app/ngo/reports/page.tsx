"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";

import { Card, Choices } from "@/features/ngo/components/blocks";
import {
  ErrorNote,
  PageHeader,
  Tabs,
  btnDark,
  btnGhost,
  field,
} from "@/features/ngo/components/ui";
import { day } from "@/features/ngo/components/when";
import { dayString } from "@/features/ngo/outreach/dates";
import {
  useImpact,
  useProgrammes,
  useReport,
} from "@/features/ngo/outreach/hooks";
import { outreachRepository } from "@/features/ngo/outreach/repository";
import { ReportTree } from "@/features/ngo/outreach/components/ReportTree";
import { Loader } from "@/shared/ui/Loader";
import { SelectField } from "@/shared/ui/SelectField";

type Kind = "activity" | "impact";

const MAX_DAYS = 366;

/** Days before today that a period starts at, by the button that sets it. */
const PERIODS = [
  { value: "29", label: "30 days" },
  { value: "89", label: "90 days" },
  { value: "364", label: "1 year" },
] as const;
type Period = (typeof PERIODS)[number]["value"] | "";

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
  const period: Period =
    to === dayString(today)
      ? (PERIODS.find((p) => from === dayString(today, Number(p.value)))
          ?.value ?? "")
      : "";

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

  const downloadIcon = <Download size={16} strokeWidth={1.9} aria-hidden />;

  return (
    <div className="ngo-stack">
      <PageHeader
        title="Reports"
        subtitle="Counts only. No name or contact detail appears in any report."
      />

      <Tabs<Kind>
        tabs={[
          { id: "activity", label: "Activity" },
          { id: "impact", label: "Impact (for funders)" },
        ]}
        active={kind}
        onChange={setKind}
      />

      <Card>
        <div className="ngo-report-bar">
          <Choices<Period>
            label="Period"
            options={[...PERIODS]}
            value={period}
            onChange={(p) => {
              setFrom(dayString(today, Number(p)));
              setTo(dayString(today));
            }}
          />
          <label className="ngo-field">
            From
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => setFrom(e.target.value)}
              className={field}
            />
          </label>
          <label className="ngo-field">
            To
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => setTo(e.target.value)}
              className={field}
            />
          </label>
          {kind === "impact" && (
            <label className="ngo-field ngo-select">
              Program
              <SelectField
                value={programme}
                onChange={(e) => setProgramme(e.target.value)}
                className={field}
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
          <div className="ngo-actions">
            {kind === "activity" ? (
              <button
                type="button"
                className={btnDark}
                disabled={!ok || busy}
                onClick={() =>
                  download(() => outreachRepository.downloadReport(range))
                }
              >
                {downloadIcon}
                Download CSV
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className={btnDark}
                  disabled={!ok || busy}
                  onClick={() =>
                    download(() =>
                      outreachRepository.downloadImpact(range, "pdf")
                    )
                  }
                >
                  {downloadIcon}
                  Download PDF
                </button>
                <button
                  type="button"
                  className={btnGhost}
                  disabled={!ok || busy}
                  onClick={() =>
                    download(() =>
                      outreachRepository.downloadImpact(range, "csv")
                    )
                  }
                >
                  {downloadIcon}
                  Download CSV
                </button>
              </>
            )}
          </div>
        </div>
        {problem && (
          <p role="alert" className="ngo-warn ngo-gaptop">
            {problem}
          </p>
        )}
      </Card>

      <ErrorNote error={downloadError ?? (ok ? active.error : null)} />

      {ok && active.isLoading && (
        <div className="ngo-waiting">
          <Loader kind="report" label="Building the report" />
        </div>
      )}
      {ok && active.data && (
        <>
          <div className="ngo-report-top">
            <p>
              {day(active.data.period.from)} to {day(active.data.period.to)}
            </p>
            {typeof active.data.suppression === "string" && (
              <span>{active.data.suppression}</span>
            )}
          </div>
          <ReportTree report={active.data} />
        </>
      )}
    </div>
  );
}
