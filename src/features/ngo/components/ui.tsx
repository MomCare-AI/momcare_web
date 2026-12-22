import { useState, type ReactNode } from "react";
import { AlertCircle, Info, LockKeyhole } from "lucide-react";

import { HubAsideContext } from "@/shared/ui/HubAside";
import { PageTitle } from "@/shared/ui/PageTitle";

/**
 * What every NGO page shares: its buttons and fields (the portal's own
 * classes, coloured by `app/ngo/ngo-theme.css`), the page heading, tabs, notes
 * and status words. The bigger pieces (cards, counters, lists) are in
 * `blocks.tsx`.
 */
export const field = "mc-input";
export const btnPrimary = "mc-btn";
export const btnDark = "mc-btn-dark";
export const btnGhost = "mc-btn-ghost";
export const btnSmall = "mc-btn-ghost mc-btn-sm";
export const btnSmallDanger = "mc-btn-ghost mc-btn-danger mc-btn-sm";
/** The compact primary: one row's main action in a table. */
export const btnSmallPrimary = "mc-btn mc-btn-sm";
/** The compact solid red: confirming an irreversible row action. */
export const btnSmallDangerSolid = "mc-btn-danger mc-btn-sm";
/** The words above a field. */
export const label = "ngo-field";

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
        <PageTitle>{title}</PageTitle>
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
  // Not allowed is not broken: it reads as a locked door, not a red alarm.
  const locked =
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    (error as { status: unknown }).status === 403;
  const Icon = locked ? LockKeyhole : AlertCircle;
  return (
    <p
      role="alert"
      className="ngo-note"
      data-tone={locked ? "locked" : "error"}
    >
      <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

export function InfoNote({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="ngo-note">
      <Info size={18} strokeWidth={1.9} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function Panel({
  title,
  aside,
  children,
}: {
  title?: string;
  /** Sits at the right of the title. */
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="ngo-card">
      {(title || aside) && (
        <div className="ngo-card-head">
          {title && <h2 className="ngo-card-title">{title}</h2>}
          {aside && <div className="ngo-card-tools">{aside}</div>}
        </div>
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
  tabs: { id: T; label: string; count?: number }[];
  active: T;
  onChange: (id: T) => void;
  /** The open tab's own content: a tab wraps its "Add ..." button in
   *  <HubAside> to put it on the right of this row. */
  children?: ReactNode;
}) {
  const [spot, setSpot] = useState<HTMLDivElement | null>(null);
  return (
    <HubAsideContext.Provider value={{ present: true, node: spot }}>
      <div className="mc-tabs-bar">
        <div role="tablist" className="mc-tabs">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active === t.id}
              onClick={() => onChange(t.id)}
              className="mc-tab"
            >
              {t.label}
              {t.count !== undefined && (
                <span className="mc-tab-count">{t.count}</span>
              )}
            </button>
          ))}
        </div>
        <div ref={setSpot} className="mc-tabs-actions" />
      </div>
      {children}
    </HubAsideContext.Provider>
  );
}

const PILL = {
  green: "stable",
  amber: "moderate",
  red: "high",
  slate: "neutral",
  teal: "info",
} as const;

export type PillTone = keyof typeof PILL;

/** A status in a word. The colour repeats the word, it never replaces it. */
export function Pill({
  tone,
  children,
}: {
  tone: PillTone;
  children: ReactNode;
}) {
  return <span className={`mc-badge mc-badge-${PILL[tone]}`}>{children}</span>;
}
