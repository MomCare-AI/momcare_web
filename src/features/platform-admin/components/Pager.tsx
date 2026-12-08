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
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        marginTop: 14,
      }}
    >
      <span className="mc-hint" style={{ margin: 0 }}>
        Page {page} of {totalPages} · {count} in total
      </span>
      <div style={{ display: "flex", gap: 8 }}>
        <button
          type="button"
          className="mc-btn-ghost"
          disabled={page <= 1 || busy}
          onClick={() => onPage(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="mc-btn-ghost"
          disabled={page >= totalPages || busy}
          onClick={() => onPage(page + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  );
}
