import { useState, type ReactNode } from "react";
import { AlertCircle, Info } from "lucide-react";

import { HubAsideContext } from "@/shared/ui/HubAside";

/**
 * Class names the NGO pages share, so the look is defined once. The sizes are
 * the hospital portal's (14px fields with 9px/12px padding, 13.5px semibold
 * buttons with 9px/16px padding); the colours and corners come from the
 * portal theme in `app/ngo/ngo-theme.css`.
 */
/** Colour, border and shadow changes ease over the portal's short duration
 *  (stilled by the portal's reduced-motion rule). */
const ease =
  "transition-[background-color,border-color,color,box-shadow] duration-150 ease-out";
export const field = `w-full rounded-xl border border-slate-300 bg-white px-3 py-[9px] text-sm text-slate-900 shadow-[var(--shadow-control)] outline-none placeholder:text-slate-400 ${ease} hover:border-[var(--c-border-strong)] focus:border-teal-600 focus:shadow-[var(--ring-focus)] focus-visible:outline-none aria-[invalid=true]:border-red-400 aria-[invalid=true]:focus:shadow-[var(--ring-error)] disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500`;
/** A filter above a list: the field's look at a fixed width, so two or three
 *  sit side by side on one row instead of each taking the full width. */
export const filterField = `${field.replace("w-full ", "")} w-56 max-w-full`;
export const btnPrimary = `inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-[9px] text-[13.5px] font-semibold text-white shadow-[var(--shadow-control)] ${ease} hover:bg-teal-700 hover:shadow-[var(--shadow-hover)] active:bg-teal-800 active:shadow-none disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none`;
export const btnGhost = `inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-[9px] text-[13.5px] font-semibold text-slate-700 shadow-[var(--shadow-control)] ${ease} hover:border-[var(--c-border-strong)] hover:bg-slate-50 hover:text-slate-900 active:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50`;
export const btnSmall = `inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 ${ease} hover:border-[var(--c-border-strong)] hover:bg-slate-50 hover:text-slate-900 active:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50`;
export const btnSmallDanger = `inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 ${ease} hover:border-red-300 hover:bg-red-50 active:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50`;

/** The compact primary: one row's main action in a table. */
export const btnSmallPrimary = `inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white ${ease} hover:bg-teal-700 active:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300`;
/** The compact solid red: confirming an irreversible row action. */
export const btnSmallDangerSolid = `inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white ${ease} hover:bg-red-700 active:bg-red-800 disabled:cursor-not-allowed disabled:bg-slate-300`;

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
      {action && <div className="mc-head-actions">{action}</div>}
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
      className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--c-high-border)] bg-[var(--c-high-soft)] px-4 py-3 text-sm text-[var(--c-high-text)]"
    >
      <AlertCircle size={16} className="mt-0.5 flex-none" aria-hidden="true" />
      <span className="min-w-0">{message}</span>
    </p>
  );
}

export function InfoNote({ children }: { children: ReactNode }) {
  return (
    <p
      role="status"
      className="mt-4 flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800"
    >
      <Info size={16} className="mt-0.5 flex-none" aria-hidden="true" />
      <span className="min-w-0">{children}</span>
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
              className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-[border-color,color] duration-150 ease-out focus-visible:rounded-t-lg focus-visible:outline-offset-[-2px] ${
                active === t.id
                  ? "border-teal-600 text-teal-700"
                  : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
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
    green:
      "border-[var(--c-stable-border)] bg-[var(--c-stable-soft)] text-[var(--c-stable-text)]",
    amber:
      "border-[var(--c-moderate-border)] bg-[var(--c-moderate-soft)] text-[var(--c-moderate-text)]",
    red: "border-[var(--c-high-border)] bg-[var(--c-high-soft)] text-[var(--c-high-text)]",
    slate: "border-slate-200 bg-slate-100 text-slate-600",
    teal: "border-teal-200 bg-teal-50 text-teal-700",
  };
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-[3px] text-xs font-semibold tabular-nums leading-[1.35] ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
