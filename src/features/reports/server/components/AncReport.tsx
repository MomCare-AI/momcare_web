"use client";

import { formatDay } from "@/shared/lib/zoned";
import { formatDateTime } from "@/shared/lib/formatDateTime";

import type { AncReport as Report } from "../types";
import { countText, percentText } from "../words";
import { Notes, Section, Stat, Stats } from "./ReportParts";

/** The WHO antenatal-care indicators this hospital's own data can honestly answer. */
export function AncReport({ report }: { report: Report }) {
  const sources = report.sources ?? {};
  return (
    <>
      <p className="mc-hint" style={{ marginTop: 0 }}>
        {formatDay(report.period.from)} to {formatDay(report.period.to)} · times
        in {report.period.timezone} · built{" "}
        {formatDateTime(report.generated_at)}
      </p>

      <Section title="Who is counted">
        <Stats>
          <Stat
            label="Pregnancies in the cohort"
            value={countText(report.cohort.pregnancies)}
          />
          <Stat
            label="Without a due date"
            value={countText(report.cohort.without_edd)}
            foot="Left out of the gestational-age indicators"
          />
        </Stats>
        <p className="mc-hint">{report.cohort.definition}</p>
      </Section>

      <Section
        title="Indicators"
        sub="Proportions over the pregnancies this hospital holds, not population coverage."
      >
        {report.indicators.length === 0 ? (
          <p className="mc-hint">No indicators for this period.</p>
        ) : (
          <div className="mc-rows">
            {report.indicators.map((i) => (
              <article key={i.code} className="mc-row" aria-label={i.name}>
                <div className="mc-main">
                  <div className="mc-title">{i.name}</div>
                  <div className="mc-meta">{i.definition}</div>
                  {i.notes ? <div className="mc-meta">{i.notes}</div> : null}
                  {Object.keys(i.excluded).length > 0 ? (
                    <div className="mc-meta">
                      Left out:{" "}
                      {Object.entries(i.excluded)
                        .map(([why, n]) => `${n} ${why.replace(/_/g, " ")}`)
                        .join(", ")}
                    </div>
                  ) : null}
                  {i.sources.length > 0 ? (
                    <div className="mc-meta">
                      Sources: {i.sources.join(", ")}
                    </div>
                  ) : null}
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div className="mc-kpi-value">{percentText(i.percent)}</div>
                  <div className="mc-hint" style={{ margin: 0 }}>
                    {i.numerator} of {i.denominator}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </Section>

      <Section
        title="Not computed here"
        sub="These need data the platform does not hold. They are listed so nobody thinks they were forgotten."
      >
        {report.not_computable.length === 0 ? (
          <p className="mc-hint">Nothing is left out.</p>
        ) : (
          <div className="mc-rows">
            {report.not_computable.map((n) => (
              <article key={n.code} className="mc-row" aria-label={n.name}>
                <div className="mc-main">
                  <div className="mc-title">{n.name}</div>
                  <div className="mc-meta">{n.reason}</div>
                </div>
              </article>
            ))}
          </div>
        )}
      </Section>

      {Object.keys(sources).length > 0 ? (
        <Section title="Sources">
          <ul className="mc-hint" style={{ paddingLeft: 18, margin: 0 }}>
            {Object.entries(sources).map(([code, text]) => (
              <li key={code}>
                <strong>{code}</strong> — {text}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Notes notes={report.notes} />
    </>
  );
}
