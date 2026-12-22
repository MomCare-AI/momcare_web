"use client";

import { useRef, useState } from "react";
import { CircleAlert, FileText, History, Mic, PencilLine } from "lucide-react";

import { PlatformApiError } from "@/features/platform-admin/api";
import { BackTo } from "@/features/platform-admin/components/BackTo";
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
import { Lead } from "@/features/platform-admin/ui/Lead";
import {
  LoadError,
  NoChart,
  Nothing,
  Panel,
  Row,
  RowsWait,
  type DotTone,
} from "@/features/platform-admin/ui/parts";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { Loader } from "@/shared/ui/Loader";

import s from "./content.module.css";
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

const STATUS_TONE: Record<VersionStatus, DotTone> = {
  draft: "soft",
  submitted: "lime",
  approved: "main",
  rejected: "high",
  published: "green",
  retired: "none",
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
    <li className={s.version}>
      <span className="mc-dot" data-tone={STATUS_TONE[v.status]}>
        <span className={s.number} aria-hidden>
          {v.number}
        </span>
      </span>
      <div>
        <p className={s.versionName}>
          <span>Version {v.number}</span>
          <span className={STATUS_BADGE[v.status]}>{v.status_display}</span>
          {hasAudio && (
            <span className="mc-badge mc-badge-info">Recording attached</span>
          )}
        </p>
        <p className={s.meta}>{history.join(" · ")}</p>
        {v.note && <p className={s.meta}>Note: {v.note}</p>}
        {v.rejection_reason && (
          <p className={s.meta}>Rejected because: {v.rejection_reason}</p>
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
          <div className={s.wording}>
            <PayloadView payload={v.payload} skip={["audio_ur"]} />
          </div>
        )}
      </div>
      <div className={s.buttons}>
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          onClick={onPreview}
        >
          Preview
        </button>
        {v.status === "draft" && (
          <>
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              onClick={onEdit}
            >
              Edit
            </button>
            <button
              type="button"
              className="mc-btn mc-btn-sm"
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
            className="mc-btn mc-btn-sm"
            disabled={busy}
            onClick={onApprove}
          >
            Approve
          </button>
        )}
        {(v.status === "approved" || v.status === "retired") && (
          <button
            type="button"
            className="mc-btn mc-btn-sm"
            disabled={busy}
            onClick={() => onStep("publish")}
          >
            {v.status === "retired" ? "Publish again" : "Publish"}
          </button>
        )}
        {v.status === "published" && kind.retirable && (
          <button
            type="button"
            className="mc-btn-ghost mc-btn-danger mc-btn-sm"
            disabled={busy}
            onClick={() => onStep("retire")}
          >
            Retire
          </button>
        )}
        {(v.status === "draft" || v.status === "submitted") && (
          <button
            type="button"
            className="mc-btn-ghost mc-btn-danger mc-btn-sm"
            onClick={onReject}
          >
            Reject
          </button>
        )}
      </div>
    </li>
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

  const back = (
    <BackTo
      label={kind?.label ?? "All keys"}
      href={`/platform/content/${type}`}
    />
  );

  if (detail.isPending || kinds.isPending) {
    return (
      <>
        {back}
        <Panel>
          <Loader label="Opening the content" />
        </Panel>
      </>
    );
  }
  if (detail.isError || !detail.data || !kind) {
    const notFound =
      detail.error instanceof PlatformApiError && detail.error.status === 404;
    return (
      <>
        {back}
        <Panel>
          {notFound ? (
            <Nothing
              Icon={FileText}
              title="Nothing here yet"
              text="There is no such content. Check the name, or add it from the list."
            />
          ) : (
            <LoadError
              title="Could not load this content"
              message={detail.error?.message ?? kinds.error?.message}
              onRetry={() => {
                void detail.refetch();
                void kinds.refetch();
              }}
            />
          )}
        </Panel>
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
      {back}
      <DecisionNotice message={notice} onClose={clear} />
      {problem && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginBottom: 16 }}
        >
          <CircleAlert size={18} strokeWidth={1.9} aria-hidden />
          {problem}
        </div>
      )}

      <Lead
        Icon={FileText}
        title={keyRow?.label ?? keyName}
        sub={keyName}
        badges={
          <span
            className={
              d.effective_source === "published"
                ? "mc-badge mc-badge-stable"
                : "mc-badge mc-badge-neutral"
            }
          >
            {source}
          </span>
        }
        actions={
          <>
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
                  <Mic size={17} strokeWidth={1.9} aria-hidden />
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
              <PencilLine size={17} strokeWidth={1.9} aria-hidden />
              Write a new version
            </button>
          </>
        }
      >
        {kind.multiple_published &&
          "Consent wording is never edited or retired once it is published. A change is a new version, and every published version stays on record."}
      </Lead>

      <Row split="even">
        <Panel title="Shown now">
          {d.effective ? (
            <PayloadView payload={d.effective} skip={["audio_ur"]} />
          ) : (
            <NoChart>Nothing is shown.</NoChart>
          )}
        </Panel>
        <Panel title="Built-in text">
          {d.default ? (
            <PayloadView payload={d.default} skip={["audio_ur"]} />
          ) : (
            <NoChart>None. This only exists as content written here.</NoChart>
          )}
        </Panel>
      </Row>

      <Panel
        title="Versions"
        count={versions.data?.count}
        sub="Draft, submit, approve, publish. A submitted version never changes."
        flush
      >
        {versions.isPending ? (
          <RowsWait count={2} />
        ) : versions.isError ? (
          <LoadError
            title="Could not load the versions"
            message={versions.error.message}
            onRetry={() => void versions.refetch()}
          />
        ) : versions.data.results.length === 0 ? (
          <Nothing
            Icon={History}
            title="No versions yet"
            text="Write a new version to change what is shown."
          />
        ) : (
          <ul
            className={s.versions}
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
          </ul>
        )}
      </Panel>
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
