"use client";

import { useRef, useState } from "react";
import Link from "next/link";

import { PlatformApiError } from "@/features/platform-admin/api";
import { DecisionModal } from "@/features/platform-admin/components/DecisionModal";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { Pager } from "@/features/platform-admin/components/Pager";
import { fmtDateTime } from "@/features/platform-admin/components/format";
import {
  useContentActions,
  useContentKey,
  useContentKeys,
  useContentKinds,
  useContentVersions,
} from "@/features/platform-admin/content/hooks";
import type {
  ContentKind,
  ContentVersion,
  VersionStatus,
} from "@/features/platform-admin/content/types";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { PayloadView } from "./PayloadView";
import { PreviewModal } from "./PreviewModal";
import { VersionEditor } from "./VersionEditor";

const STATUS_BADGE: Record<VersionStatus, string> = {
  draft: "mc-badge mc-badge-neutral",
  submitted: "mc-badge mc-badge-medium",
  approved: "mc-badge mc-badge-info",
  rejected: "mc-badge mc-badge-high",
  published: "mc-badge mc-badge-stable",
  retired: "mc-badge mc-badge-neutral",
};

type Step = "submit" | "publish" | "retire";

function who(
  label: string,
  by: { name: string } | null,
  at: string | null
): string | null {
  return at ? `${label} ${fmtDateTime(at)}${by ? ` by ${by.name}` : ""}` : null;
}

function Version({
  v,
  kind,
  onEdit,
  onPreview,
  onStep,
  onApprove,
  onReject,
  busy,
}: {
  v: ContentVersion;
  kind: ContentKind;
  onEdit: () => void;
  onPreview: () => void;
  onStep: (step: Step) => void;
  onApprove: () => void;
  onReject: () => void;
  busy: boolean;
}) {
  const [open, setOpen] = useState(false);
  const history = [
    who("Written", v.created_by, v.created_at),
    who("Submitted", v.submitted_by, v.submitted_at),
    who("Approved", v.approved_by, v.approved_at),
    who("Rejected", v.rejected_by, v.rejected_at),
    who("Published", v.published_by, v.published_at),
    who("Retired", v.retired_by, v.retired_at),
  ].filter(Boolean);
  const hasAudio = kind.has_audio && Boolean(v.payload.audio_ur);

  return (
    <div className="mc-row" style={{ alignItems: "flex-start" }}>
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
          Version {v.number}
          <span className={STATUS_BADGE[v.status]}>{v.status_display}</span>
          {hasAudio && (
            <span className="mc-badge mc-badge-info">Recording attached</span>
          )}
        </div>
        <div className="mc-row-meta">{history.join(" · ")}</div>
        {v.note && (
          <div className="mc-row-meta" style={{ marginTop: 4 }}>
            Note: {v.note}
          </div>
        )}
        {v.rejection_reason && (
          <div className="mc-row-meta" style={{ marginTop: 4 }}>
            Rejected because: {v.rejection_reason}
          </div>
        )}
        <button
          type="button"
          className="mc-link"
          style={{ marginTop: 6 }}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Hide wording" : "Show wording"}
        </button>
        {open && (
          <div style={{ marginTop: 10 }}>
            <PayloadView payload={v.payload} skip={["audio_ur"]} />
          </div>
        )}
      </div>
      <div
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          justifyContent: "flex-end",
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onPreview}>
          Preview
        </button>
        {v.status === "draft" && (
          <>
            <button type="button" className="mc-btn-ghost" onClick={onEdit}>
              Edit
            </button>
            <button
              type="button"
              className="mc-btn"
              disabled={busy}
              onClick={() => onStep("submit")}
            >
              Submit
            </button>
          </>
        )}
        {v.status === "submitted" && (
          <button
            type="button"
            className="mc-btn"
            disabled={busy}
            onClick={onApprove}
          >
            Approve
          </button>
        )}
        {(v.status === "approved" || v.status === "retired") && (
          <button
            type="button"
            className="mc-btn"
            disabled={busy}
            onClick={() => onStep("publish")}
          >
            {v.status === "retired" ? "Publish again" : "Publish"}
          </button>
        )}
        {v.status === "published" && kind.retirable && (
          <button
            type="button"
            className="mc-btn-ghost mc-btn-danger"
            disabled={busy}
            onClick={() => onStep("retire")}
          >
            Retire
          </button>
        )}
        {(v.status === "draft" || v.status === "submitted") && (
          <button
            type="button"
            className="mc-btn-ghost mc-btn-danger"
            onClick={onReject}
          >
            Reject
          </button>
        )}
      </div>
    </div>
  );
}

/** One piece of content: the built-in text, what is served now, and every version with the step it is at. */
export function ContentKeyDetail({
  type,
  keyName,
}: {
  type: string;
  keyName: string;
}) {
  const kinds = useContentKinds();
  const keys = useContentKeys(type);
  const detail = useContentKey(type, keyName);
  const [page, setPage] = useState(1);
  const versions = useContentVersions(type, keyName, "", page);
  const actions = useContentActions(type, keyName);
  const { notice, show, clear } = useDecisionNotice();
  const [writing, setWriting] = useState(false);
  const [editing, setEditing] = useState<ContentVersion | null>(null);
  const [previewing, setPreviewing] = useState<ContentVersion | null>(null);
  const [rejecting, setRejecting] = useState<ContentVersion | null>(null);
  const [confirm, setConfirm] = useState<{
    v: ContentVersion;
    step: Step;
  } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const kind = kinds.data?.results.find((k) => k.type === type);
  const keyRow = keys.data?.results.find((r) => r.key === keyName);

  if (detail.isPending || kinds.isPending) {
    return (
      <div className="mc-rows">
        <RowSkeleton count={4} variant="plain" />
      </div>
    );
  }
  if (detail.isError || !detail.data || !kind) {
    const notFound =
      detail.error instanceof PlatformApiError && detail.error.status === 404;
    return (
      <>
        <Link href={`/platform/content/${type}`} className="mc-link">
          All keys
        </Link>
        <EmptyState
          title={notFound ? "Nothing here yet" : "Could not load this content"}
          text={
            notFound
              ? "There is no such content. Check the name, or add it from the list."
              : (detail.error?.message ??
                kinds.error?.message ??
                "Try again in a moment.")
          }
        />
      </>
    );
  }
  const d = detail.data;

  const runStep = async (v: ContentVersion, step: Step | "approve") => {
    setProblem(null);
    try {
      await actions.step.mutateAsync({ id: v.id, step });
      setConfirm(null);
      show(
        step === "submit"
          ? `Version ${v.number} submitted. It now waits for approval.`
          : step === "approve"
            ? `Version ${v.number} approved. It was test-rendered first.`
            : step === "publish"
              ? `Version ${v.number} is live.`
              : `Version ${v.number} retired.`
      );
    } catch (e) {
      setConfirm(null);
      setProblem(e instanceof Error ? e.message : "That step was refused.");
    }
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setProblem(null);
    try {
      const draft = await actions.audio.mutateAsync({ file });
      show(
        `Recording saved on draft ${draft.number}. It goes through approval like any version.`
      );
    } catch (e) {
      setProblem(
        e instanceof Error ? e.message : "Could not upload the recording."
      );
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const source =
    d.effective_source === "published" && d.published_version
      ? `Version ${d.published_version.number} is live`
      : d.effective_source === "default"
        ? "The built-in text is shown"
        : "Nothing is shown yet";

  return (
    <>
      <Link href={`/platform/content/${type}`} className="mc-link">
        {kind.label}
      </Link>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
          flexWrap: "wrap",
          margin: "10px 0 14px",
        }}
      >
        <div>
          <h1 className="mc-h1" style={{ marginBottom: 6 }}>
            {keyRow?.label ?? keyName}
          </h1>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span className="mc-hint" style={{ margin: 0 }}>
              {keyName}
            </span>
            <span
              className={
                d.effective_source === "published"
                  ? "mc-badge mc-badge-stable"
                  : "mc-badge mc-badge-neutral"
              }
            >
              {source}
            </span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {kind.has_audio && (
            <>
              <input
                ref={fileRef}
                type="file"
                hidden
                aria-label="Urdu recording file"
                accept=".mp3,.m4a,.ogg,audio/mpeg,audio/mp4,audio/ogg"
                onChange={(e) => void upload(e.target.files?.[0])}
              />
              <button
                type="button"
                className="mc-btn-ghost"
                disabled={actions.audio.isPending}
                onClick={() => fileRef.current?.click()}
              >
                {actions.audio.isPending
                  ? "Uploading…"
                  : "Upload Urdu recording"}
              </button>
            </>
          )}
          <button
            type="button"
            className="mc-btn"
            onClick={() => setWriting(true)}
          >
            Write a new version
          </button>
        </div>
      </div>

      <DecisionNotice message={notice} onClose={clear} />
      {problem && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginBottom: 14 }}
        >
          {problem}
        </div>
      )}
      {kind.multiple_published && (
        <p className="mc-hint" style={{ marginBottom: 14 }}>
          Consent wording is never edited or retired once it is published. A
          change is a new version, and every published version stays on record.
        </p>
      )}

      <div className="mc-grid-even">
        <Card>
          <CardHeader>
            <h2 className="mc-card-title">Built-in text</h2>
          </CardHeader>
          <CardBody>
            {d.default ? (
              <PayloadView payload={d.default} skip={["audio_ur"]} />
            ) : (
              <p className="mc-hint" style={{ margin: 0 }}>
                None. This only exists as content written here.
              </p>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader>
            <h2 className="mc-card-title">Shown now</h2>
          </CardHeader>
          <CardBody>
            {d.effective ? (
              <PayloadView payload={d.effective} skip={["audio_ur"]} />
            ) : (
              <p className="mc-hint" style={{ margin: 0 }}>
                Nothing is shown.
              </p>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Versions</h2>
            <p className="mc-card-sub">
              Draft, submit, approve, publish. A submitted version never
              changes.
            </p>
          </div>
        </CardHeader>
        {versions.isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={2} variant="plain" />
            </div>
          </CardBody>
        ) : versions.isError ? (
          <CardBody>
            <div className="mc-alert mc-alert-error" role="alert">
              {versions.error.message}
            </div>
          </CardBody>
        ) : versions.data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              title="No versions yet"
              text="Write a new version to change what is shown."
            />
          </CardBody>
        ) : (
          <div
            className="mc-rows"
            aria-busy={versions.isPlaceholderData}
            style={{ opacity: versions.isPlaceholderData ? 0.55 : 1 }}
          >
            {versions.data.results.map((v) => (
              <Version
                key={v.id}
                v={v}
                kind={kind}
                busy={actions.step.isPending}
                onEdit={() => setEditing(v)}
                onPreview={() => setPreviewing(v)}
                onStep={(step) => setConfirm({ v, step })}
                onApprove={() => void runStep(v, "approve")}
                onReject={() => setRejecting(v)}
              />
            ))}
          </div>
        )}
      </Card>
      {versions.data && (
        <Pager
          page={versions.data.page}
          totalPages={versions.data.total_pages}
          count={versions.data.count}
          onPage={setPage}
          busy={versions.isPlaceholderData}
        />
      )}

      {(writing || editing) && (
        <VersionEditor
          kind={kind}
          keyName={keyName}
          detail={d}
          keyRow={keyRow}
          version={editing ?? undefined}
          onClose={() => {
            setWriting(false);
            setEditing(null);
          }}
          onSaved={(saved) => {
            setWriting(false);
            setEditing(null);
            show(`Draft ${saved.number} saved. Submit it when it is ready.`);
          }}
        />
      )}
      {previewing && (
        <PreviewModal
          version={previewing}
          languages={kind.languages}
          onClose={() => setPreviewing(null)}
        />
      )}
      {rejecting && (
        <DecisionModal
          open
          onClose={() => setRejecting(null)}
          title={`Reject version ${rejecting.number}`}
          subtitle="This version is finished. To go on, write a new one."
          fieldLabel="Reason"
          hint="Required. The person who wrote it reads this."
          required
          confirmLabel="Reject"
          danger
          onConfirm={async (reason) => {
            await actions.reject.mutateAsync({ id: rejecting.id, reason });
            show(`Version ${rejecting.number} rejected.`);
          }}
        />
      )}
      <ConfirmDialog
        open={confirm !== null}
        title={
          confirm?.step === "submit"
            ? `Submit version ${confirm.v.number}`
            : confirm?.step === "publish"
              ? `Publish version ${confirm.v.number}`
              : `Retire version ${confirm?.v.number ?? ""}`
        }
        message={
          confirm?.step === "submit"
            ? "Once submitted, its wording is fixed and cannot be edited. It then waits for approval."
            : confirm?.step === "publish"
              ? kind.multiple_published
                ? "It becomes the current wording and is recorded as published. Earlier published versions stay on record."
                : "It is shown to everyone at once and replaces the live version, which is retired. It is checked again first."
              : d.default
                ? "It stops being shown. The built-in text is shown again."
                : "It stops being shown, and since there is no built-in text, nothing is shown for this."
        }
        confirmLabel={
          confirm?.step === "submit"
            ? "Submit"
            : confirm?.step === "publish"
              ? "Publish"
              : "Retire"
        }
        busy={actions.step.isPending}
        onConfirm={() => confirm && void runStep(confirm.v, confirm.step)}
        onClose={() => setConfirm(null)}
      />
    </>
  );
}
