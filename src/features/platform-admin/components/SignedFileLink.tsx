"use client";

import { useState } from "react";
import { ExternalLink, FileText, type LucideIcon } from "lucide-react";

import type { SignedLink } from "../types";

/**
 * A stored file (licence scan, NGO document) is opened only through a short
 * signed link the server mints on request, and every mint is audited. The link
 * is asked for on click and then shown as a plain anchor, so a pop-up blocker
 * never swallows it.
 */
export function SignedFileLink({
  label,
  Icon = FileText,
  load,
}: {
  label: string;
  Icon?: LucideIcon;
  /** Resolves to the minted link, or null when the file is no longer stored. */
  load: () => Promise<SignedLink | null>;
}) {
  const [state, setState] = useState<
    | { kind: "idle" }
    | { kind: "loading" }
    | { kind: "ready"; link: SignedLink }
    | { kind: "gone" }
    | { kind: "error"; message: string }
  >({ kind: "idle" });

  const open = async () => {
    setState({ kind: "loading" });
    try {
      const link = await load();
      setState(link ? { kind: "ready", link } : { kind: "gone" });
    } catch (e) {
      setState({
        kind: "error",
        message: e instanceof Error ? e.message : "The link could not be made.",
      });
    }
  };

  if (state.kind === "ready") {
    const minutes = Math.max(1, Math.round(state.link.expires_in / 60));
    return (
      <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
        <a
          className="mc-btn mc-btn-sm"
          href={state.link.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink size={15} strokeWidth={2} aria-hidden />
          Open {state.link.filename || "file"}
        </a>
        <span className="mc-hint" style={{ margin: 0 }}>
          link works for {minutes} min
        </span>
      </span>
    );
  }
  if (state.kind === "gone") {
    return <span className="mc-hint">The file is no longer stored.</span>;
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      <button
        type="button"
        className="mc-btn-ghost mc-btn-sm"
        disabled={state.kind === "loading"}
        onClick={open}
      >
        <Icon size={15} strokeWidth={2} aria-hidden />
        {state.kind === "loading" ? "Preparing…" : label}
      </button>
      {state.kind === "error" && (
        <span role="alert" className="mc-field-error" style={{ margin: 0 }}>
          {state.message}
        </span>
      )}
    </span>
  );
}
