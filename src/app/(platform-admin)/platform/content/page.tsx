"use client";

import Link from "next/link";

import { useContentKinds } from "@/features/platform-admin/content/hooks";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

export default function ContentPage() {
  const { data, isPending, isError, error } = useContentKinds();

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Content</h1>
          <p className="mc-sub">
            The wording the platform serves: emails, pregnancy tips, weekly
            content, consent texts, danger-sign wording and crisis helplines.
            The built-in text always stays; a published version only replaces it
            while it passes its checks. Every change is written, submitted,
            approved and published.
          </p>
        </div>
      </div>

      {isPending ? (
        <Card>
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={4} variant="plain" />
            </div>
          </CardBody>
        </Card>
      ) : isError ? (
        <Card>
          <CardBody>
            <EmptyState
              title="Could not load the content kinds"
              text={error.message}
            />
          </CardBody>
        </Card>
      ) : (
        <Card>
          <div className="mc-rows">
            {data.results.map((k) => {
              const v = k.versions;
              const progress = [
                v.published > 0 ? `${v.published} live` : null,
                v.submitted > 0 ? `${v.submitted} awaiting approval` : null,
                v.approved > 0
                  ? `${v.approved} approved, not yet published`
                  : null,
                v.draft > 0
                  ? `${v.draft} ${v.draft === 1 ? "draft" : "drafts"}`
                  : null,
              ].filter(Boolean);
              return (
                <Link
                  key={k.type}
                  href={`/platform/content/${k.type}`}
                  className="mc-row mc-row-link"
                  aria-label={k.label}
                >
                  <div className="mc-row-main">
                    <div className="mc-row-title">{k.label}</div>
                    <div className="mc-row-meta">{k.description}</div>
                    <div className="mc-row-meta" style={{ marginTop: 4 }}>
                      {progress.length > 0
                        ? progress.join(" · ")
                        : "Nothing changed yet"}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      )}
    </>
  );
}
