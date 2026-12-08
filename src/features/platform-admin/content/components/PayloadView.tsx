import { specFor } from "@/features/platform-admin/content/fields";
import type { Payload } from "@/features/platform-admin/content/types";

function Value({ name, value }: { name: string; value: unknown }) {
  const rtl = name.endsWith("_ur");
  if (typeof value === "boolean") return <>{value ? "Yes" : "No"}</>;
  if (value === null || value === undefined || value === "") return <>—</>;
  if (Array.isArray(value)) {
    if (value.length === 0) return <>—</>;
    return (
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        {value.map((item, i) => (
          <li key={i}>
            {item && typeof item === "object"
              ? Object.values(item as Record<string, unknown>)
                  .filter((v) => v !== "" && v !== null && v !== undefined)
                  .join(" · ")
              : String(item)}
          </li>
        ))}
      </ul>
    );
  }
  if (typeof value === "object") return <code>{JSON.stringify(value)}</code>;
  return (
    <span
      dir={rtl ? "rtl" : undefined}
      style={{ whiteSpace: "pre-wrap", display: "block" }}
    >
      {String(value)}
    </span>
  );
}

/** The fields of a piece of content, labelled, in words a reader would use. */
export function PayloadView({
  payload,
  skip = [],
}: {
  payload: Payload;
  /** Fields to leave out (for example the recording's id). */
  skip?: string[];
}) {
  const names = Object.keys(payload).filter((n) => !skip.includes(n));
  if (names.length === 0) return <p className="mc-hint">Nothing here.</p>;
  return (
    <dl style={{ margin: 0, display: "grid", gap: 10 }}>
      {names.map((name) => (
        <div key={name}>
          <dt className="mc-pair-label">{specFor(name).label}</dt>
          <dd className="mc-pair-value" style={{ margin: 0 }}>
            <Value name={name} value={payload[name]} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
