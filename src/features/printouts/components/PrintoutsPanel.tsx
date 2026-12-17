"use client";

import { Download, Printer, RefreshCw } from "lucide-react";
import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { formatZoned } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";

import { usePrintout, useRequestPrintout } from "../hooks";
import type { Printout, PrintoutKind } from "../types";
import {
  FEATURE_OFF_TEXT,
  KIND_LABEL,
  KIND_TEXT,
  STATUS_BADGE,
  STATUS_LABEL,
  isFeatureOff,
  linkLife,
} from "../words";

function PrintoutRow({
  initial,
  zone,
}: {
  initial: Printout;
  zone: string | null;
}) {
  const q = usePrintout(initial);
  const p = q.data;
  return (
    <article
      className="mc-row"
      aria-label={`${KIND_LABEL[p.kind]} asked ${formatZoned(p.created_at, zone)}`}
      style={{ alignItems: "flex-start" }}
    >
      <div className="mc-main">
        <div className="mc-title">{KIND_LABEL[p.kind]}</div>
        <div className="mc-meta tabular-nums">
          Asked {formatZoned(p.created_at, zone)}
          {p.status === "ready" && p.expires_at
            ? ` · the file stays until ${formatZoned(p.expires_at, zone)}`
            : ""}
        </div>
        {p.status === "ready" && p.download && (
          <div className="mc-hint">
            The link works for {linkLife(p.download.expires_in)}. Ask for a new
            link if it has run out.
          </div>
        )}
        {p.status === "failed" && (
          <div
            className="mc-meta"
            role="alert"
            style={{ color: "var(--c-critical-text)" }}
          >
            {p.error || "The file could not be built."}
          </div>
        )}
        {p.status === "expired" && (
          <div className="mc-meta">
            The file has been removed. Ask for it again.
          </div>
        )}
      </div>
      <span
        className={`mc-badge ${STATUS_BADGE[p.status]}`}
        style={{ flex: "none" }}
      >
        {STATUS_LABEL[p.status]}
      </span>
      {p.status === "ready" && p.download && (
        <div className="mc-row-actions">
          <a
            className="mc-btn-ghost mc-btn-sm"
            href={p.download.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Download size={14} aria-hidden /> Download
          </a>
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            disabled={q.isFetching}
            onClick={() => void q.refetch()}
          >
            <RefreshCw
              size={14}
              aria-hidden
              className={
                q.isFetching ? "animate-spin motion-reduce:animate-none" : ""
              }
            />
            New link
          </button>
        </div>
      )}
    </article>
  );
}

/**
 * Print her antenatal card or discharge summary. The PDF is built in the background and leaves only
 * through a short signed link. Screening answers are never printed. English only.
 */
export function PrintoutsPanel({
  pregnancyId,
  zone,
}: {
  pregnancyId: string;
  zone: string | null;
}) {
  const request = useRequestPrintout(pregnancyId);
  const [made, setMade] = useState<Printout[]>([]);
  const [refused, setRefused] = useState<string[]>([]);
  const [off, setOff] = useState(false);

  const ask = (kind: PrintoutKind) => {
    setRefused([]);
    request.mutate(kind, {
      onSuccess: (p) => setMade((m) => [p, ...m]),
      onError: (e) => {
        if (isFeatureOff(e)) setOff(true);
        else setRefused(refusalMessages(e, "Could not start the printout."));
      },
    });
  };

  if (off)
    return <p className="mc-alert mc-alert-notice">{FEATURE_OFF_TEXT}</p>;

  return (
    <>
      <Card style={{ marginBottom: 18 }}>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Print a summary</h2>
            <p className="mc-card-sub">
              Built in the background as a PDF. Mood screening answers are never
              printed. English only.
            </p>
          </div>
        </CardHeader>
        <CardBody>
          <div className="mc-rows -my-2 [&>.mc-row]:px-0!">
            {(Object.keys(KIND_LABEL) as PrintoutKind[]).map((kind) => (
              <article
                key={kind}
                className="mc-row"
                aria-label={KIND_LABEL[kind]}
              >
                <div className="mc-main">
                  <div className="mc-title">{KIND_LABEL[kind]}</div>
                  <div className="mc-meta">{KIND_TEXT[kind]}</div>
                </div>
                <button
                  type="button"
                  className="mc-btn-ghost"
                  disabled={request.isPending}
                  onClick={() => ask(kind)}
                >
                  <Printer size={15} aria-hidden />
                  {request.isPending && request.variables === kind
                    ? "Asking…"
                    : `Make the ${KIND_LABEL[kind].toLowerCase()}`}
                </button>
              </article>
            ))}
          </div>
          {refused.length > 0 && (
            <div
              className="mc-alert mc-alert-error"
              role="alert"
              style={{ marginTop: 12 }}
            >
              {refused.map((m) => (
                <div key={m}>{m}</div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {made.length > 0 && (
        <Card>
          <CardHeader>
            <div>
              <h2 className="mc-card-title">Asked on this page</h2>
              <p className="mc-card-sub">
                The list clears when you leave the page. Each link is
                short-lived: ask for a new one if it runs out.
              </p>
            </div>
          </CardHeader>
          <CardBody>
            <div className="mc-rows -my-2 [&>.mc-row]:px-0!">
              {made.map((p) => (
                <PrintoutRow key={p.id} initial={p} zone={zone} />
              ))}
            </div>
          </CardBody>
        </Card>
      )}
    </>
  );
}
