"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { fmtDate } from "@/features/platform-admin/components/format";
import {
  useContentKeys,
  useContentKinds,
} from "@/features/platform-admin/content/hooks";
import type { ContentKeyRow } from "@/features/platform-admin/content/types";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

/** A tip's key is a slug; a country's helplines are keyed by its ISO code in capitals. */
function normaliseKey(type: string, raw: string): string {
  const text = raw.trim();
  if (type === "crisis_helpline") return text.toUpperCase();
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function Row({ type, r }: { type: string; r: ContentKeyRow }) {
  const body = (
    <div className="mc-row-main">
      <div
        className="mc-row-title"
        style={{
          display: "flex",
          gap: 10,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        {r.locked ? r.key : r.label}
        {r.locked ? (
          <span className="mc-badge mc-badge-neutral">Never changed here</span>
        ) : r.published_version ? (
          <span className="mc-badge mc-badge-stable">
            Version {r.published_version.number} is live
          </span>
        ) : r.has_default ? (
          <span className="mc-badge mc-badge-neutral">Built-in text</span>
        ) : (
          <span className="mc-badge mc-badge-neutral">Nothing shown yet</span>
        )}
      </div>
      <div className="mc-row-meta">
        {r.locked
          ? r.label
          : [
              r.key !== r.label ? r.key : null,
              r.published_version?.published_at
                ? `Published ${fmtDate(r.published_version.published_at)}`
                : null,
              r.drafts > 0
                ? `${r.drafts} ${r.drafts === 1 ? "draft" : "drafts"}`
                : null,
              r.awaiting_approval > 0
                ? `${r.awaiting_approval} awaiting approval`
                : null,
              r.approved > 0
                ? `${r.approved} approved, not yet published`
                : null,
            ]
              .filter(Boolean)
              .join(" · ") || "No changes in progress"}
      </div>
    </div>
  );
  if (r.locked) return <div className="mc-row">{body}</div>;
  return (
    <Link
      href={`/platform/content/${type}/${encodeURIComponent(r.key)}`}
      className="mc-row mc-row-link"
      aria-label={r.label}
    >
      {body}
    </Link>
  );
}

/** Every key of one kind of content, with what is live and what is waiting. */
export function ContentKeys({ type }: { type: string }) {
  const router = useRouter();
  const kinds = useContentKinds();
  const keys = useContentKeys(type);
  const [search, setSearch] = useState("");
  const [fresh, setFresh] = useState("");
  const kind = kinds.data?.results.find((k) => k.type === type);

  if (keys.isPending) {
    return (
      <div className="mc-rows">
        <RowSkeleton count={4} variant="plain" />
      </div>
    );
  }
  if (keys.isError) {
    return (
      <>
        <Link href="/platform/content" className="mc-link">
          All content
        </Link>
        <EmptyState
          title="Could not load this content"
          text={keys.error.message}
        />
      </>
    );
  }

  const needle = search.trim().toLowerCase();
  const rows = keys.data.results.filter(
    (r) =>
      !needle ||
      r.key.toLowerCase().includes(needle) ||
      r.label.toLowerCase().includes(needle)
  );

  return (
    <>
      <Link href="/platform/content" className="mc-link">
        All content
      </Link>
      <h1 className="mc-h1" style={{ margin: "10px 0 6px" }}>
        {keys.data.label}
      </h1>
      {kind && (
        <p className="mc-sub" style={{ marginBottom: 18 }}>
          {kind.description}
        </p>
      )}

      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "flex-end",
          marginBottom: 16,
        }}
      >
        <input
          maxLength={100}
          type="search"
          className="mc-input"
          style={{ maxWidth: 300 }}
          placeholder="Search"
          aria-label="Search this content"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {kind?.new_keys && (
          <form
            style={{ display: "flex", gap: 8, alignItems: "flex-end" }}
            onSubmit={(e) => {
              e.preventDefault();
              const key = normaliseKey(type, fresh);
              if (key)
                router.push(
                  `/platform/content/${type}/${encodeURIComponent(key)}`
                );
            }}
          >
            <div>
              <label className="mc-label" htmlFor="new-key">
                {type === "crisis_helpline"
                  ? "Add a country (two letters)"
                  : "Add a new one (a short name)"}
              </label>
              <input
                maxLength={80}
                id="new-key"
                className="mc-input"
                value={fresh}
                onChange={(e) => setFresh(e.target.value)}
              />
            </div>
            <button type="submit" className="mc-btn" disabled={!fresh.trim()}>
              Start
            </button>
          </form>
        )}
      </div>

      <Card>
        {rows.length === 0 ? (
          <CardBody>
            <EmptyState
              title="Nothing here yet"
              text={
                kind?.new_keys
                  ? "Add the first one above."
                  : "No content matches."
              }
            />
          </CardBody>
        ) : (
          <div className="mc-rows">
            {rows.map((r) => (
              <Row key={r.key} type={type} r={r} />
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
