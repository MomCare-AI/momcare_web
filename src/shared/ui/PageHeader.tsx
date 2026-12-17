import type { ReactNode } from "react";

/**
 * The one page-header shape every portal page shares: the page's title,
 * an optional one-line description under it, and the page's actions at the
 * right end (they wrap under the title on a narrow screen). Renders the
 * same `.mc-head` / `.mc-h1` / `.mc-sub` markup pages already write by hand,
 * so swapping a hand-written header for this changes nothing a test reads:
 * the title is still the page's only `<h1>`.
 *
 * `actions` should hold at most one primary button (`mc-btn`); the rest are
 * `mc-btn-ghost`.
 */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={className ? `mc-head ${className}` : "mc-head"}>
      <div style={{ minWidth: 0 }}>
        <h1 className="mc-h1">{title}</h1>
        {description ? <p className="mc-sub">{description}</p> : null}
      </div>
      {actions ? <div className="mc-head-actions">{actions}</div> : null}
    </div>
  );
}
