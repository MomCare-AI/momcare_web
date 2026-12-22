import {
  FileText,
  Globe,
  HeartPulse,
  House,
  MessageSquareText,
  Package,
  Send,
  Siren,
  Target,
  Tent,
  Users,
  Watch,
  type LucideIcon,
} from "lucide-react";

import { Dot } from "@/features/ngo/components/blocks";
import { InfoNote, Pill } from "@/features/ngo/components/ui";
import { AxisBars } from "@/shared/ui/charts";
import { chartsOf } from "../reportCharts";
import type { Report, ReportValue } from "../types";

const WORDS: Record<string, string> = {
  sdg_context: "The goal behind this work",
  programmes: "Programs",
  how_this_report_relates: "How this report relates to it",
  mean_out_of_5: "Average, out of 5",
};

/** `from_mothers_app` to `From mothers app`, `offline_rate_percent` to `Offline rate`. */
export function labelFor(key: string): string {
  if (WORDS[key]) return WORDS[key];
  const words = key
    .replace(/_percent$/, "")
    .replace(/_/g, " ")
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

type Obj = { [key: string]: ReportValue };
const isObj = (v: ReportValue): v is Obj =>
  typeof v === "object" && v !== null && !Array.isArray(v);
type Scalar = string | number | boolean | null;
const isScalar = (v: ReportValue): v is Scalar =>
  v === null || typeof v !== "object";

/** One value. Counts the server hid ("<5") stay exactly as sent, as text. */
export function formatValue(key: string, v: Scalar): string {
  if (v === null) return "Not available";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "number") {
    const n = v.toLocaleString("en-US");
    return key.endsWith("_percent") ? `${n}%` : n;
  }
  // The server hides this count so nobody can be worked out from the others.
  if (v === "withheld") return "Hidden";
  return v;
}

const SCOPE_LABEL: Record<string, string> = {
  ngo: "Whole organisation",
  programme: "This program only",
};

const ICON: Record<string, LucideIcon> = {
  bands: Watch,
  applications: FileText,
  camps: Tent,
  emergencies: Siren,
  programmes: Target,
  sdg_context: Globe,
  reach: Users,
  home_visits: House,
  screenings: HeartPulse,
  referrals: Send,
  supplies: Package,
  surveys: MessageSquareText,
};

/** Longer than this is a sentence: it gets its own line, not a cell. */
const SENTENCE = 40;

function Charts({ section, data }: { section: string; data: Obj }) {
  return chartsOf(section, data).map((c) => (
    <div key={c.unit} className="ngo-report-chart">
      <AxisBars
        label={`${labelFor(section)}: ${c.unit.toLowerCase()}`}
        yLabel={c.unit}
        height={180}
        legend={false}
        series={[{ key: "n", label: c.unit, tone: "main" }]}
        bars={c.bars}
      />
      {c.hidden.length > 0 && (
        <p className="ngo-hint">
          Too small to draw, so nobody can be recognised: {c.hidden.join(", ")}.
        </p>
      )}
    </div>
  ));
}

function Rows({ data, section }: { data: Obj; section: string }) {
  const scalars = Object.entries(data).filter(
    (e): e is [string, Scalar] =>
      e[0] !== "scope" && e[0] !== "suppressed" && isScalar(e[1])
  );
  const isSentence = ([, v]: [string, Scalar]) =>
    typeof v === "string" && v.length > SENTENCE;
  const values = scalars.filter((e) => !isSentence(e));
  const sentences = scalars.filter(isSentence);
  const nested = Object.entries(data).filter(
    ([, v]) => v !== null && typeof v === "object"
  );
  return (
    <>
      <Charts section={section} data={data} />
      {values.length > 0 && (
        <dl className="ngo-values">
          {values.map(([k, v]) => (
            <div key={k}>
              <dt>{labelFor(k)}</dt>
              <dd data-muted={v === null || undefined}>{formatValue(k, v)}</dd>
            </div>
          ))}
        </dl>
      )}
      {data.suppressed === true && (
        <p className="ngo-hint">Hidden: there are fewer than 5 cases.</p>
      )}
      {sentences.map(([k, v]) => (
        <p key={k} className="ngo-hint">
          <b>{labelFor(k)}.</b> {v}
        </p>
      ))}
      {nested.map(([k, v]) => (
        <div key={k} className="ngo-report-part">
          <h3 className="ngo-h3">{labelFor(k)}</h3>
          <Node value={v} section={k} />
        </div>
      ))}
    </>
  );
}

function Node({ value, section }: { value: ReportValue; section: string }) {
  if (Array.isArray(value)) {
    if (value.length === 0)
      return <p className="ngo-text">Nothing in this period.</p>;
    return (
      <ul className="ngo-report-list">
        {value.map((item, i) => (
          <li key={i}>
            {isObj(item) ? (
              <Entry item={item} />
            ) : (
              formatValue("", item as Scalar)
            )}
          </li>
        ))}
      </ul>
    );
  }
  if (isObj(value)) return <Rows data={value} section={section} />;
  return <p className="ngo-text">{formatValue("", value as Scalar)}</p>;
}

/** The key that names an entry of a list, so it reads as its title. */
const NAMES = ["title", "item", "survey", "question", "area"];

/** An indicator the server could not compute is said so, with its reason. */
function Entry({ item }: { item: Obj }) {
  const notComputable = item.status === "not_computable";
  const { status, reason, ...rest } = item;
  void status;
  const name = NAMES.find((k) => typeof rest[k] === "string");
  const title = name ? (rest[name] as string) : null;
  if (name) delete rest[name];
  return (
    <>
      {(title || notComputable) && (
        <p className="ngo-report-name">
          <span>{title}</span>
          {notComputable && <Pill tone="slate">Not computable</Pill>}
        </p>
      )}
      <Rows data={rest} section="" />
      {typeof reason === "string" && <p className="ngo-hint">{reason}</p>}
    </>
  );
}

/** Top-level keys that are page furniture, not report sections. */
const SKIP = new Set([
  "period",
  "suppression",
  "generated_at",
  "ngo_name",
  "ngo_badge",
  "programme",
]);

export function ReportTree({ report }: { report: Report }) {
  const parts = Object.entries(report).filter(
    ([k, v]) => !SKIP.has(k) && v !== undefined
  ) as [string, ReportValue][];
  const sections = parts.filter(([, v]) => !isScalar(v));
  const remarks = parts.filter((e): e is [string, Scalar] => isScalar(e[1]));
  return (
    <>
      <div className="ngo-report">
        {sections.map(([key, value]) => {
          const scope =
            isObj(value) && typeof value.scope === "string"
              ? SCOPE_LABEL[value.scope]
              : null;
          return (
            <section key={key} className="ngo-card">
              <div className="ngo-program-head">
                <Dot icon={ICON[key] ?? FileText} size={18} />
                <h2 className="ngo-card-title ngo-item-main">
                  {labelFor(key)}
                </h2>
                {scope && <Pill tone="teal">{scope}</Pill>}
              </div>
              <Node value={value} section={key} />
            </section>
          );
        })}
      </div>
      {remarks.map(([key, value]) => (
        <InfoNote key={key}>{formatValue(key, value)}</InfoNote>
      ))}
    </>
  );
}
