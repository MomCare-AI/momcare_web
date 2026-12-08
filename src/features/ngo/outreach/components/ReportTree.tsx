import { Panel, Pill } from "@/features/ngo/components/ui";

import type { Report, ReportValue } from "../types";

/** `from_mothers_app` to `From mothers app`, `offline_rate_percent` to `Offline rate`. */
export function labelFor(key: string): string {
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
  return v;
}

const SCOPE_LABEL: Record<string, string> = {
  ngo: "Whole organisation",
  programme: "This program only",
};

function Rows({ data }: { data: Obj }) {
  const scalars = Object.entries(data).filter(
    (e): e is [string, Scalar] => e[0] !== "scope" && isScalar(e[1])
  );
  const nested = Object.entries(data).filter(
    ([, v]) => v !== null && typeof v === "object"
  );
  return (
    <>
      {scalars.length > 0 && (
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {scalars.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 text-sm">
              <dt className="text-slate-500">{labelFor(k)}</dt>
              <dd className="text-right font-medium text-slate-900">
                {formatValue(k, v)}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {nested.map(([k, v]) => (
        <div key={k} className="mt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {labelFor(k)}
          </h3>
          <div className="mt-2 border-l-2 border-slate-100 pl-4">
            <Node value={v} />
          </div>
        </div>
      ))}
    </>
  );
}

function Node({ value }: { value: ReportValue }) {
  if (Array.isArray(value)) {
    if (value.length === 0)
      return <p className="text-sm text-slate-500">Nothing in this period.</p>;
    return (
      <ul className="space-y-3">
        {value.map((item, i) => (
          <li key={i} className="rounded-xl bg-slate-50 p-3">
            {isObj(item) ? (
              <Item item={item} />
            ) : (
              <span className="text-sm">{formatValue("", item as Scalar)}</span>
            )}
          </li>
        ))}
      </ul>
    );
  }
  if (isObj(value)) return <Rows data={value} />;
  return (
    <p className="text-sm font-medium">{formatValue("", value as Scalar)}</p>
  );
}

/** An indicator the server could not compute is said so, with its reason. */
function Item({ item }: { item: Obj }) {
  const notComputable = item.status === "not_computable";
  const { status, reason, ...rest } = item;
  void status;
  return (
    <>
      {notComputable && (
        <p className="mb-1">
          <Pill tone="slate">Not computable</Pill>
        </p>
      )}
      <Rows data={rest} />
      {typeof reason === "string" && (
        <p className="mt-2 text-sm text-slate-600">{reason}</p>
      )}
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
  const sections = Object.entries(report).filter(
    ([k, v]) => !SKIP.has(k) && v !== undefined
  ) as [string, ReportValue][];
  return (
    <div className="space-y-4">
      {typeof report.suppression === "string" && (
        <p className="rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-800">
          {report.suppression}
        </p>
      )}
      {sections.map(([key, value]) => {
        const scope =
          isObj(value) && typeof value.scope === "string"
            ? SCOPE_LABEL[value.scope]
            : null;
        return (
          <Panel key={key} title={labelFor(key)}>
            {scope && (
              <p className="mb-3">
                <Pill tone="teal">{scope}</Pill>
              </p>
            )}
            <Node value={value} />
          </Panel>
        );
      })}
    </div>
  );
}
