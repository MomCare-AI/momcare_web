"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  BadgeCheck,
  BadgeX,
  BookOpen,
  CircleAlert,
  Gauge,
  Pencil,
  ShieldPlus,
  Trash2,
  Watch,
} from "lucide-react";

import { BackTo } from "@/features/platform-admin/components/BackTo";
import { DecisionModal } from "@/features/platform-admin/components/DecisionModal";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { Pager } from "@/features/platform-admin/components/Pager";
import {
  fmtDate,
  fmtDateTime,
} from "@/features/platform-admin/components/format";
import history from "@/features/platform-admin/components/history.module.css";
import { PlatformApiError } from "@/features/platform-admin/api";
import {
  useDeleteDeviceModel,
  useDeviceModel,
  useRevoke,
  useSaveDeviceModel,
  useValidations,
} from "@/features/platform-admin/devices/hooks";
import type { DeviceValidation } from "@/features/platform-admin/devices/types";
import { vitalWords } from "@/features/platform-admin/devices/words";
import { Lead } from "@/features/platform-admin/ui/Lead";
import {
  Facts,
  LoadError,
  Nothing,
  Panel,
  Row,
  RowsWait,
} from "@/features/platform-admin/ui/parts";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { Loader } from "@/shared/ui/Loader";

import { CalibrationReportCard } from "./CalibrationReportCard";
import { DeviceModelForm } from "./DeviceModelForm";
import { ValidationForm } from "./ValidationForm";

const KIND: Record<string, string> = {
  calibration_report: "Cuff calibration report",
  published_study: "Published study",
};

function Evidence({
  modelId,
  retired,
  onApprove,
  onNotice,
}: {
  modelId: string;
  retired: boolean;
  onApprove: () => void;
  onNotice: (message: string) => void;
}) {
  const [page, setPage] = useState(1);
  const [revoking, setRevoking] = useState<DeviceValidation | null>(null);
  const { data, isPending, isError, error, isPlaceholderData, refetch } =
    useValidations(modelId, page);
  const revoke = useRevoke(modelId);

  return (
    <Panel
      title="Evidence"
      count={data?.count || undefined}
      sub="One firmware version at a time. Bands on an approved version give verified readings; all others stay unverified."
      tools={
        <button
          type="button"
          className="mc-btn"
          disabled={retired}
          title={retired ? "A retired model cannot be approved" : undefined}
          onClick={onApprove}
        >
          <ShieldPlus size={17} strokeWidth={1.9} aria-hidden />
          Approve a firmware
        </button>
      }
    >
      {isPending ? (
        <RowsWait count={2} />
      ) : isError ? (
        <LoadError
          title="Could not load the evidence"
          message={error?.message}
          onRetry={() => void refetch()}
        />
      ) : data.results.length === 0 ? (
        <Nothing
          Icon={BadgeX}
          title="No evidence yet"
          text="Nothing is approved. Readings from this model are marked unverified."
        />
      ) : (
        <ol
          className={history.line}
          aria-busy={isPlaceholderData}
          style={{ opacity: isPlaceholderData ? 0.55 : 1 }}
        >
          {data.results.map((v) => {
            const Icon = !v.is_active
              ? BadgeX
              : v.evidence_kind === "published_study"
                ? BookOpen
                : Gauge;
            return (
              <li key={v.id}>
                <span
                  className="mc-dot"
                  data-tone={v.is_active ? "green" : "none"}
                >
                  <Icon size={18} strokeWidth={2} aria-hidden />
                </span>
                <div className={history.text}>
                  <p className={history.title}>
                    <b style={{ fontWeight: 500 }}>
                      Firmware {v.firmware_version}
                    </b>
                    <span
                      className={
                        v.is_active
                          ? "mc-badge mc-badge-stable"
                          : "mc-badge mc-badge-neutral"
                      }
                    >
                      {v.is_active ? "Approved" : "Withdrawn"}
                    </span>
                  </p>
                  <p className={history.meta}>
                    {KIND[v.evidence_kind] ?? v.evidence_kind}
                    {v.evidence_reference && <> · {v.evidence_reference}</>}
                  </p>
                  <p className={history.meta}>
                    {v.vitals_covered.length > 0 && (
                      <>Covers {vitalWords(v.vitals_covered)} · </>
                    )}
                    Approved {fmtDateTime(v.validated_at)}
                    {v.validated_by_email && <> by {v.validated_by_email}</>}
                  </p>
                  {!v.is_active && (
                    <p className={history.meta}>
                      Withdrawn {fmtDateTime(v.revoked_at)}
                      {v.revoked_by_email && <> by {v.revoked_by_email}</>}
                      {v.revoke_reason && <> · {v.revoke_reason}</>}
                    </p>
                  )}
                  {v.note && <p className={history.note}>{v.note}</p>}
                </div>
                {v.is_active && (
                  <button
                    type="button"
                    className="mc-btn-ghost mc-btn-danger mc-btn-sm"
                    onClick={() => setRevoking(v)}
                  >
                    Withdraw
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {data && (
        <div>
          <Pager
            page={data.page}
            totalPages={data.total_pages}
            count={data.count}
            onPage={setPage}
            busy={isPlaceholderData}
          />
        </div>
      )}

      {revoking && (
        <DecisionModal
          open
          onClose={() => setRevoking(null)}
          title={`Withdraw firmware ${revoking.firmware_version}`}
          subtitle="Its bands' new readings become unverified at once. Readings already stored keep the flag they had."
          fieldLabel="Reason"
          hint="Required, 5 to 1000 characters. Kept in the activity log."
          required
          confirmLabel="Withdraw approval"
          danger
          onConfirm={async (reason) => {
            await revoke.mutateAsync({ validationId: revoking.id, reason });
            onNotice(
              `Approval of firmware ${revoking.firmware_version} withdrawn.`
            );
          }}
        />
      )}
    </Panel>
  );
}

/** One band model: its details, the evidence behind its approval, and how it agrees with cuffs. */
export function DeviceModelDetail({ id }: { id: string }) {
  const router = useRouter();
  const {
    data: model,
    isPending,
    isError,
    error,
    refetch,
  } = useDeviceModel(id);
  const save = useSaveDeviceModel();
  const del = useDeleteDeviceModel();
  const { notice, show, clear } = useDecisionNotice();
  const [editing, setEditing] = useState(false);
  const [approving, setApproving] = useState(false);
  const [confirm, setConfirm] = useState<"retire" | "delete" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const back = (
    <BackTo label="All band models" href="/platform/device-models" />
  );

  if (isPending) {
    return (
      <>
        {back}
        <Panel>
          <Loader kind="band" label="Opening the band model" />
        </Panel>
      </>
    );
  }
  if (isError || !model) {
    const notFound = error instanceof PlatformApiError && error.status === 404;
    return (
      <>
        {back}
        <Panel>
          {notFound ? (
            <Nothing
              Icon={Watch}
              title="Band model not found"
              text="It may have been removed."
            />
          ) : (
            <LoadError
              title="Could not load this model"
              message={error?.message}
              onRetry={() => void refetch()}
            />
          )}
        </Panel>
      </>
    );
  }

  const name = `${model.manufacturer} ${model.model_name}`;

  const setActive = async (is_active: boolean) => {
    setProblem(null);
    try {
      await save.mutateAsync({ id: model.id, input: { is_active } });
      setConfirm(null);
      show(is_active ? `${name} is in use again.` : `${name} retired.`);
    } catch (e) {
      setConfirm(null);
      setProblem(
        e instanceof Error ? e.message : "Could not change the model."
      );
    }
  };

  const remove = async () => {
    setProblem(null);
    try {
      await del.mutateAsync(model.id);
      router.replace("/platform/device-models");
    } catch (e) {
      setConfirm(null);
      setProblem(
        e instanceof Error ? e.message : "Could not remove the model."
      );
    }
  };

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
        Icon={Watch}
        surface={model.is_approved ? "leaf" : "soft"}
        title={name}
        badges={
          <>
            {model.is_approved ? (
              <span className="mc-badge mc-badge-stable">
                <BadgeCheck size={14} strokeWidth={2.2} aria-hidden />
                Approved
              </span>
            ) : (
              <span className="mc-badge mc-badge-neutral">Not approved</span>
            )}
            {!model.is_active && (
              <span className="mc-badge mc-badge-medium">Retired</span>
            )}
          </>
        }
        actions={
          <>
            <button
              type="button"
              className="mc-btn-dark"
              onClick={() => setEditing(true)}
            >
              <Pencil size={16} strokeWidth={2} aria-hidden />
              Edit
            </button>
            <button
              type="button"
              className="mc-btn-ghost"
              onClick={() =>
                model.is_active ? setConfirm("retire") : void setActive(true)
              }
            >
              {model.is_active ? (
                <Archive size={16} strokeWidth={2} aria-hidden />
              ) : (
                <ArchiveRestore size={16} strokeWidth={2} aria-hidden />
              )}
              {model.is_active ? "Retire" : "Bring back"}
            </button>
            <button
              type="button"
              className="mc-btn-ghost mc-btn-danger"
              onClick={() => setConfirm("delete")}
            >
              <Trash2 size={16} strokeWidth={2} aria-hidden />
              Remove
            </button>
          </>
        }
      />

      <Row split="even">
        <Panel title="The model">
          <Facts
            columns={2}
            items={[
              { label: "Measures", value: vitalWords(model.vitals_supported) },
              {
                label: "Bands registered",
                value: `${model.device_count} across all hospitals`,
              },
              {
                label: "Approved firmware",
                value: !model.is_approved
                  ? "None"
                  : model.validated_firmware &&
                      model.validated_firmware.length > 0
                    ? model.validated_firmware.join(", ")
                    : "Any firmware",
              },
              { label: "Notes", value: model.notes },
              { label: "Added", value: fmtDate(model.created_at) },
              { label: "Last changed", value: fmtDate(model.updated_at) },
            ]}
          />
        </Panel>
        <Evidence
          modelId={model.id}
          retired={!model.is_active}
          onApprove={() => setApproving(true)}
          onNotice={show}
        />
      </Row>
      <CalibrationReportCard id={model.id} />

      {editing && (
        <DeviceModelForm
          model={model}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            show(`${name} saved.`);
          }}
        />
      )}
      {approving && (
        <ValidationForm
          model={model}
          onClose={() => setApproving(false)}
          onSaved={() => {
            setApproving(false);
            show("Firmware approved. Its bands now give verified readings.");
          }}
        />
      )}
      <ConfirmDialog
        open={confirm === "retire"}
        title={`Retire ${name}`}
        message="New bands can no longer choose this model, and its existing bands' new readings become unverified. Nothing already stored changes."
        confirmLabel="Retire"
        busy={save.isPending}
        onConfirm={() => void setActive(false)}
        onClose={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "delete"}
        title={`Remove ${name}`}
        message="This removes the model from the catalogue. It only works when no band is registered with it; otherwise retire it instead."
        confirmLabel="Remove"
        busy={del.isPending}
        onConfirm={() => void remove()}
        onClose={() => setConfirm(null)}
      />
    </>
  );
}
