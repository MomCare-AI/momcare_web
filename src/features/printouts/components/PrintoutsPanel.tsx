"use client";

import { Download, FileText, Printer, RefreshCw } from "lucide-react";
import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { formatZoned } from "@/shared/lib/zoned";

import { usePrintout, useRequestPrintout } from "../hooks";
import type { Printout, PrintoutKind } from "../types";
import {
  FEATURE_OFF_TEXT,
  KIND_LABEL,
  KIND_TEXT,
  STATUS_BADGE,
  STATUS_LABEL,
  isBuilding,
  isFeatureOff,
  linkLife,
} from "../words";
import s from "./printouts.module.css";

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
      className={s.made}
      data-status={p.status}
      aria-label={`${KIND_LABEL[p.kind]} asked ${formatZoned(p.created_at, zone)}`}
    >
      <span className={s.fileIcon} aria-hidden>
        <FileText size={22} strokeWidth={1.8} />
      </span>
      <div className={s.madeMain}>
        <div className={s.madeTop}>
          <b>{KIND_LABEL[p.kind]}</b>
          <span className={`mc-badge ${STATUS_BADGE[p.status]}`}>
            {STATUS_LABEL[p.status]}
          </span>
        </div>
        <div className={s.meta}>
          Asked {formatZoned(p.created_at, zone)}
          {p.status === "ready" && p.expires_at
            ? `, the file stays until ${formatZoned(p.expires_at, zone)}`
            : ""}
        </div>
        {isBuilding(p.status) && (
          <span className={s.building} aria-hidden>
            <span />
          </span>
        )}
        {p.status === "ready" && p.download && (
          <div className={s.meta}>
            The link works for {linkLife(p.download.expires_in)}. Ask for a new
            link if it has run out.
          </div>
        )}
        {p.status === "failed" && (
          <div className={s.failed} role="alert">
            {p.error || "The file could not be built."}
          </div>
        )}
        {p.status === "expired" && (
          <div className={s.meta}>
            The file has been removed. Ask for it again.
          </div>
        )}
      </div>
      {p.status === "ready" && p.download && (
        <div className={s.madeActions}>
          <a
            className="mc-btn mc-btn-sm"
            href={p.download.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Download size={15} aria-hidden /> Download
          </a>
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            disabled={q.isFetching}
            onClick={() => void q.refetch()}
          >
            <RefreshCw
              size={15}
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
    <div className={s.page}>
      <section className={s.panel} aria-label="Print a summary">
        <header className={s.head}>
          <h2>Print a summary</h2>
          <p>
            Built in the background as a PDF. Mood screening answers are never
            printed. English only.
          </p>
        </header>
        <div className={s.kinds}>
          {(Object.keys(KIND_LABEL) as PrintoutKind[]).map((kind) => (
            <article
              key={kind}
              className={s.kind}
              data-kind={kind}
              aria-label={KIND_LABEL[kind]}
            >
              <span className={s.paper} aria-hidden>
                <span className={s.paperHead} />
                <span className={s.paperBand} />
                <span />
                <span />
                <span />
                <span data-short />
              </span>
              <div className={s.kindMain}>
                <h3>{KIND_LABEL[kind]}</h3>
                <p>{KIND_TEXT[kind]}</p>
                <button
                  type="button"
                  className="mc-btn"
                  disabled={request.isPending}
                  onClick={() => ask(kind)}
                >
                  <Printer size={16} aria-hidden />
                  {request.isPending && request.variables === kind
                    ? "Asking…"
                    : `Make the ${KIND_LABEL[kind].toLowerCase()}`}
                </button>
              </div>
            </article>
          ))}
        </div>
        {refused.length > 0 && (
          <div className="mc-alert mc-alert-error" role="alert">
            {refused.map((m) => (
              <div key={m}>{m}</div>
            ))}
          </div>
        )}
      </section>

      {made.length > 0 && (
        <section className={s.panel} aria-label="Asked on this page">
          <header className={s.head}>
            <h2>Asked on this page</h2>
            <p>
              The list clears when you leave the page. Each link is short-lived:
              ask for a new one if it runs out.
            </p>
          </header>
          <div className={s.madeList}>
            {made.map((p) => (
              <PrintoutRow key={p.id} initial={p} zone={zone} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
