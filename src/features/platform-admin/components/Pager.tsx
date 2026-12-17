"use client";

/** Previous / Next for a paginated console list; renders nothing for a single page. */
export function Pager({
  page,
  totalPages,
  count,
  onPage,
  busy,
}: {
  page: number;
  totalPages: number;
  count: number;
  onPage: (page: number) => void;
  busy?: boolean;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav
      aria-label="Pages"
      className="mc-pager flex-wrap"
      style={{ marginTop: 16 }}
    >
      <span className="mc-pager-label">
        Page {page} of {totalPages} · {count} in total
      </span>
      <div style={{ display: "flex", gap: 8 }}>
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          disabled={page <= 1 || busy}
          onClick={() => onPage(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          disabled={page >= totalPages || busy}
          onClick={() => onPage(page + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  );
}
