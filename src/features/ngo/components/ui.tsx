import { useState, type ReactNode } from "react";

import { HubAsideContext } from "@/shared/ui/HubAside";

/**
 * Class names the NGO pages share, so the look is defined once. The sizes are
 * the hospital portal's (14px fields with 9px/12px padding, 13.5px semibold
 * buttons with 9px/16px padding); the colours and corners come from the
 * portal theme in `app/ngo/ngo-theme.css`.
 */
export const field =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-[9px] text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 disabled:bg-slate-50";
/** A filter above a list: the field's look at a fixed width, so two or three
 *  sit side by side on one row instead of each taking the full width. */
export const filterField = `${field.replace("w-full ", "")} w-56 max-w-full`;
export const btnPrimary =
  "rounded-xl bg-teal-600 px-4 py-[9px] text-[13.5px] font-semibold text-white hover:bg-teal-700 disabled:bg-slate-300";
export const btnGhost =
  "rounded-xl border border-slate-300 px-4 py-[9px] text-[13.5px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";
export const btnSmall =
  "rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";
export const btnSmallDanger =
  "rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50";

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mc-head">
      <div>
        <h1 className="mc-h1">{title}</h1>
        {subtitle && <p className="mc-sub">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** A failed request, in the server's own words. Nothing is shown when `error` is empty. */
export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  const message =
    error instanceof Error ? error.message : "Something went wrong.";
  return (
    <p
      role="alert"
      className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {message}
    </p>
  );
}

export function InfoNote({ children }: { children: ReactNode }) {
  return (
    <p
      role="status"
      className="mt-4 rounded-xl bg-teal-50 px-4 py-3 text-sm text-teal-800"
    >
      {children}
    </p>
  );
}

export function Panel({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {title && (
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
  children,
}: {
  tabs: { id: T; label: string }[];
  active: T;
  onChange: (id: T) => void;
  /** The open tab's own content: a tab wraps its "Add ..." button in
   *  <HubAside> to put it on the right of this row. */
  children?: ReactNode;
}) {
  const [spot, setSpot] = useState<HTMLDivElement | null>(null);
  return (
    <HubAsideContext.Provider value={{ present: true, node: spot }}>
      <div className="mt-6 flex flex-wrap items-end gap-x-3 border-b border-slate-200">
        <div role="tablist" className="flex flex-wrap gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active === t.id}
              onClick={() => onChange(t.id)}
              className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium ${
                active === t.id
                  ? "border-teal-600 text-teal-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div ref={setSpot} className="ml-auto pb-2 empty:hidden" />
      </div>
      {children}
    </HubAsideContext.Provider>
  );
}

export function Pill({
  tone,
  children,
}: {
  tone: "green" | "amber" | "red" | "slate" | "teal";
  children: ReactNode;
}) {
  const tones = {
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-800",
    red: "bg-red-50 text-red-700",
    slate: "bg-slate-100 text-slate-600",
    teal: "bg-teal-50 text-teal-700",
  };
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-[11px] py-1 text-xs font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
