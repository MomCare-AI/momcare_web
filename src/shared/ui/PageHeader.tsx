import type { ReactNode } from "react";

import { PageTitle, useTitleLifted } from "./PageTitle";

/**
 * The one page-header shape every portal page shares: the page's title,
 * an optional one-line description under it, and the page's actions at the
 * right end (they wrap under the title on a narrow screen). In a portal the
 * title goes to the shell's own row (see PageTitle) and this one holds the
 * rest; it is the page's only `<h1>` either way.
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
  const lifted = useTitleLifted();
  if (lifted && !description && !actions) {
    return <PageTitle>{title}</PageTitle>;
  }
  return (
    <div className={className ? `mc-head ${className}` : "mc-head"}>
      <div style={{ minWidth: 0 }}>
        <PageTitle>{title}</PageTitle>
        {description ? <p className="mc-sub">{description}</p> : null}
      </div>
      {actions ? <div className="mc-head-actions">{actions}</div> : null}
    </div>
  );
}
