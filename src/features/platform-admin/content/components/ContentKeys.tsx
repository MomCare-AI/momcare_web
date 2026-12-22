"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Lock, Plus } from "lucide-react";

import { BackTo } from "@/features/platform-admin/components/BackTo";
import { fmtDate } from "@/features/platform-admin/components/format";
import {
  useContentKeys,
  useContentKinds,
} from "@/features/platform-admin/content/hooks";
import type { ContentKeyRow } from "@/features/platform-admin/content/types";
import { shareOf } from "@/features/platform-admin/ui/chartData";
import {
  DataTable,
  FilterBar,
  LoadError,
  Nothing,
  Panel,
  Row,
  SearchBox,
  Stack,
  Who,
  type Column,
} from "@/features/platform-admin/ui/parts";
import { ShareRows } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";

import s from "./content.module.css";

/** A tip's key is a slug; a country's helplines are keyed by its ISO code in capitals. */
function normaliseKey(type: string, raw: string): string {
  const text = raw.trim();
  if (type === "crisis_helpline") return text.toUpperCase();
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** What people read for this key now. */
const showing = (r: ContentKeyRow) =>
  r.locked
    ? "locked"
    : r.published_version
      ? "live"
      : r.has_default
        ? "default"
        : "none";

const COLUMNS: Column<ContentKeyRow>[] = [
  {
    key: "name",
    label: "Content",
    width: "minmax(0, 1.6fr)",
    cell: (r) => (
      <Who
        picture={
          <span className="mc-dot" data-tone={r.locked ? "none" : "soft"}>
            {r.locked ? (
              <Lock size={18} strokeWidth={1.9} aria-hidden />
            ) : (
              <FileText size={19} strokeWidth={1.9} aria-hidden />
            )}
          </span>
        }
        name={r.locked ? r.key : r.label}
        sub={r.locked ? r.label : r.key !== r.label ? r.key : undefined}
      />
    ),
  },
  {
    key: "shown",
    label: "Shown now",
    width: "190px",
    full: true,
    cell: (r) =>
      r.locked ? (
        <span className="mc-badge mc-badge-neutral">Never changed here</span>
      ) : r.published_version ? (
        <span className="mc-badge mc-badge-stable">
          Version {r.published_version.number} is live
        </span>
      ) : r.has_default ? (
        <span className="mc-badge mc-badge-neutral">Built-in text</span>
      ) : (
        <span className="mc-badge mc-badge-neutral">Nothing shown yet</span>
      ),
  },
  {
    key: "progress",
    label: "Changes in progress",
    width: "minmax(0, 1.2fr)",
    full: true,
    cell: (r) =>
      r.locked
        ? "—"
        : [
            r.published_version?.published_at
              ? `Published ${fmtDate(r.published_version.published_at)}`
              : null,
            r.drafts > 0
              ? `${r.drafts} ${r.drafts === 1 ? "draft" : "drafts"}`
              : null,
            r.awaiting_approval > 0
              ? `${r.awaiting_approval} awaiting approval`
              : null,
            r.approved > 0 ? `${r.approved} approved, not yet published` : null,
          ]
            .filter(Boolean)
            .join(" · ") || "No changes in progress",
  },
];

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
      <>
        <BackTo label="All content" href="/platform/content" />
        <Panel>
          <Loader label="Opening the content" />
        </Panel>
      </>
    );
  }
  if (keys.isError) {
    return (
      <>
        <BackTo label="All content" href="/platform/content" />
        <Panel>
          <LoadError
            title="Could not load this content"
            message={keys.error.message}
            onRetry={() => void keys.refetch()}
          />
        </Panel>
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
      <BackTo
        label="All content"
        href="/platform/content"
        title={keys.data.label}
      />

      <FilterBar>
        {kind?.new_keys && (
          <form
            className={s.add}
            onSubmit={(e) => {
              e.preventDefault();
              const key = normaliseKey(type, fresh);
              if (key)
                router.push(
                  `/platform/content/${type}/${encodeURIComponent(key)}`
                );
            }}
          >
            <label htmlFor="new-key">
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
            <button type="submit" className="mc-btn" disabled={!fresh.trim()}>
              <Plus size={17} strokeWidth={2.2} aria-hidden />
              Start
            </button>
          </form>
        )}
        <SearchBox
          label="Search this content"
          placeholder="Search"
          value={search}
          onChange={setSearch}
        />
      </FilterBar>

      <Row split="side">
        <Panel
          title={keys.data.label}
          count={rows.length}
          sub={kind?.description}
          flush
        >
          {rows.length === 0 ? (
            <Nothing
              Icon={FileText}
              title="Nothing here yet"
              text={
                kind?.new_keys
                  ? "Add the first one above."
                  : "No content matches."
              }
            />
          ) : (
            <DataTable
              label={keys.data.label}
              columns={COLUMNS}
              rows={rows}
              keyOf={(r) => r.key}
              hrefOf={(r) =>
                r.locked
                  ? undefined
                  : `/platform/content/${type}/${encodeURIComponent(r.key)}`
              }
              nameOf={(r) => r.label}
            />
          )}
        </Panel>
        {rows.length > 0 && (
          <Stack>
            <Panel title="What people read now">
              <ShareRows
                label="Content by what is shown"
                slices={shareOf(rows, showing, [
                  { key: "live", label: "Written here", tone: "main" },
                  { key: "default", label: "Built in", tone: "lime" },
                  { key: "none", label: "Nothing yet", tone: "none" },
                  { key: "locked", label: "Fixed for safety", tone: "ink" },
                ]).filter((x) => x.value > 0)}
              />
            </Panel>
          </Stack>
        )}
      </Row>
    </>
  );
}
