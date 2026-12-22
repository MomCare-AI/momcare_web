"use client";

import { ChevronDown } from "lucide-react";

import {
  Figure,
  Figures,
  NoFigures,
  Panel,
} from "@/features/reports/components/Panel";

import type { AncIndicator, AncReport as Report } from "../types";
import { countText, percentText } from "../words";
import { Explained, Notes, ReportLine } from "./ReportParts";
import s from "./serverReports.module.css";

/** The WHO antenatal-care indicators this hospital's own data can honestly answer. */
export function AncReport({ report }: { report: Report }) {
  const sources = Object.entries(report.sources ?? {});
  const { cohort, indicators, not_computable: gaps } = report;
  return (
    <>
      <ReportLine
        period={report.period}
        generatedAt={report.generated_at}
        scope={report.scope}
      />

      <Panel
        title="Indicators"
        note="Proportions over the pregnancies this hospital holds, not population coverage."
        className={s.wide}
      >
        <Figures>
          <Figure
            label="Pregnancies in the cohort"
            value={countText(cohort.pregnancies)}
          />
          <Figure
            label="Without a due date"
            value={countText(cohort.without_edd)}
            note="Left out of the gestational-age indicators"
          />
        </Figures>
        <p className={s.note} style={{ marginTop: 0 }}>
          {cohort.definition}
        </p>
        {indicators.length === 0 ? (
          <NoFigures>No indicators for this period.</NoFigures>
        ) : (
          <>
            {indicators.map((i) => (
              <Indicator key={i.code} indicator={i} />
            ))}
            <div className={s.scaleAxis} aria-hidden>
              <span />
              <span>
                {[0, 25, 50, 75, 100].map((n) => (
                  <span key={n}>{n}%</span>
                ))}
              </span>
              <span />
            </div>
          </>
        )}
      </Panel>

      <Panel
        title="Not computed here"
        note="These need data the platform does not hold. They are listed so nobody thinks they were forgotten."
        className={s.wide}
      >
        {gaps.length === 0 ? (
          <NoFigures>Nothing is left out.</NoFigures>
        ) : (
          <div className={s.gaps}>
            {gaps.map((n) => (
              <article key={n.code} className={s.gap} aria-label={n.name}>
                <h4>{n.name}</h4>
                <p>{n.reason}</p>
              </article>
            ))}
          </div>
        )}
      </Panel>

      {sources.length > 0 ? (
        <Panel title="Sources">
          <Explained items={sources} />
        </Panel>
      ) : null}

      <Notes notes={report.notes} />
    </>
  );
}

function Indicator({ indicator: i }: { indicator: AncIndicator }) {
  const excluded = Object.entries(i.excluded).filter(([, n]) => n > 0);
  return (
    <article className={s.indicator} aria-label={i.name}>
      <h4>{i.name}</h4>
      <div
        className={s.scale}
        data-none={i.percent === null ? "true" : undefined}
      >
        {i.percent === null ? (
          <em>No pregnancy to count yet</em>
        ) : (
          <span style={{ width: `${i.percent}%` }} />
        )}
      </div>
      <div className={s.percent}>
        <b>{percentText(i.percent)}</b>
        <span>
          {i.numerator} of {i.denominator}
        </span>
      </div>
      <details className={s.how}>
        <summary>
          How it is counted
          <ChevronDown size={15} strokeWidth={1.9} aria-hidden />
        </summary>
        <p>{i.definition}</p>
        {i.notes ? <p>{i.notes}</p> : null}
        {excluded.length > 0 ? (
          <p>
            Left out:{" "}
            {excluded
              .map(([why, n]) => `${n} ${why.replace(/_/g, " ")}`)
              .join(", ")}
          </p>
        ) : null}
        {i.sources.length > 0 ? <p>Sources: {i.sources.join(", ")}</p> : null}
      </details>
    </article>
  );
}
