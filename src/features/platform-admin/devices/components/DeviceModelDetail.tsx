"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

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
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Pair } from "@/shared/ui/Pair";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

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
  const { data, isPending, isError, error, isPlaceholderData } = useValidations(
    modelId,
    page
  );
  const revoke = useRevoke(modelId);

  return (
    <Card style={{ marginBottom: 18 }}>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">Evidence</h2>
          <p className="mc-card-sub">
            One firmware version at a time. Bands on an approved version give
            verified readings; all others stay unverified.
          </p>
        </div>
        <button
          type="button"
          className="mc-btn"
          disabled={retired}
          title={retired ? "A retired model cannot be approved" : undefined}
          onClick={onApprove}
        >
          Approve a firmware
        </button>
      </CardHeader>
      {isPending ? (
        <CardBody>
          <div className="mc-rows">
            <RowSkeleton count={2} variant="plain" />
          </div>
        </CardBody>
      ) : isError ? (
        <CardBody>
          <div className="mc-alert mc-alert-error" role="alert">
            {error?.message ?? "The evidence could not be loaded."}
          </div>
        </CardBody>
      ) : data.results.length === 0 ? (
        <CardBody>
          <EmptyState
            title="No evidence yet"
            text="Nothing is approved. Readings from this model are marked unverified."
          />
        </CardBody>
      ) : (
        <div
          className="mc-rows"
          aria-busy={isPlaceholderData}
          style={{ opacity: isPlaceholderData ? 0.55 : 1 }}
        >
          {data.results.map((v) => (
            <div key={v.id} className="mc-row">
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
                  Firmware {v.firmware_version}
                  <span
                    className={
                      v.is_active
                        ? "mc-badge mc-badge-stable"
                        : "mc-badge mc-badge-neutral"
                    }
                  >
                    {v.is_active ? "Approved" : "Withdrawn"}
                  </span>
                </div>
                <div className="mc-row-meta">
                  {KIND[v.evidence_kind] ?? v.evidence_kind}
                  {v.evidence_reference && <> · {v.evidence_reference}</>}
                </div>
                {v.note && (
                  <div className="mc-row-meta" style={{ marginTop: 4 }}>
                    {v.note}
                  </div>
                )}
                <div className="mc-row-meta" style={{ marginTop: 4 }}>
                  {v.vitals_covered.length > 0 && (
                    <>Covers {vitalWords(v.vitals_covered)} · </>
                  )}
                  Approved {fmtDateTime(v.validated_at)}
                  {v.validated_by_email && <> by {v.validated_by_email}</>}
                </div>
                {!v.is_active && (
                  <div className="mc-row-meta" style={{ marginTop: 4 }}>
                    Withdrawn {fmtDateTime(v.revoked_at)}
                    {v.revoked_by_email && <> by {v.revoked_by_email}</>}
                    {v.revoke_reason && <> · {v.revoke_reason}</>}
                  </div>
                )}
              </div>
              {v.is_active && (
                <button
                  type="button"
                  className="mc-btn-ghost mc-btn-danger"
                  onClick={() => setRevoking(v)}
                >
                  Withdraw
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {data && (
        <div style={{ padding: "0 18px 14px" }}>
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
    </Card>
  );
}

/** One band model: its details, the evidence behind its approval, and how it agrees with cuffs. */
export function DeviceModelDetail({ id }: { id: string }) {
  const router = useRouter();
  const { data: model, isPending, isError, error } = useDeviceModel(id);
  const save = useSaveDeviceModel();
  const del = useDeleteDeviceModel();
  const { notice, show, clear } = useDecisionNotice();
  const [editing, setEditing] = useState(false);
  const [approving, setApproving] = useState(false);
  const [confirm, setConfirm] = useState<"retire" | "delete" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  if (isPending) {
    return (
      <div className="mc-rows">
        <RowSkeleton count={4} variant="plain" />
      </div>
    );
  }
  if (isError || !model) {
    const notFound = error instanceof PlatformApiError && error.status === 404;
    return (
      <>
        <Link href="/platform/device-models" className="mc-link">
          All band models
        </Link>
        <EmptyState
          title={
            notFound ? "Band model not found" : "Could not load this model"
          }
          text={
            notFound
              ? "It may have been removed."
              : (error?.message ?? "Try again in a moment.")
          }
        />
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
      <Link href="/platform/device-models" className="mc-link">
        All band models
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
            {name}
          </h1>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {model.is_approved ? (
              <span className="mc-badge mc-badge-stable">Approved</span>
            ) : (
              <span className="mc-badge mc-badge-neutral">Not approved</span>
            )}
            {!model.is_active && (
              <span className="mc-badge mc-badge-medium">Retired</span>
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="mc-btn-ghost"
            onClick={() => setEditing(true)}
          >
            Edit
          </button>
          <button
            type="button"
            className="mc-btn-ghost"
            onClick={() =>
              model.is_active ? setConfirm("retire") : void setActive(true)
            }
          >
            {model.is_active ? "Retire" : "Bring back"}
          </button>
          <button
            type="button"
            className="mc-btn-ghost mc-btn-danger"
            onClick={() => setConfirm("delete")}
          >
            Remove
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

      <Card style={{ marginBottom: 18 }}>
        <CardBody>
          <div className="mc-pairs">
            <Pair label="Measures" value={vitalWords(model.vitals_supported)} />
            <Pair
              label="Bands registered"
              value={`${model.device_count} across all hospitals`}
            />
            <Pair
              label="Approved firmware"
              value={
                !model.is_approved
                  ? "None"
                  : model.validated_firmware &&
                      model.validated_firmware.length > 0
                    ? model.validated_firmware.join(", ")
                    : "Any firmware"
              }
            />
            <Pair label="Notes" value={model.notes} />
            <Pair label="Added" value={fmtDate(model.created_at)} />
            <Pair label="Last changed" value={fmtDate(model.updated_at)} />
          </div>
        </CardBody>
      </Card>

      <Evidence
        modelId={model.id}
        retired={!model.is_active}
        onApprove={() => setApproving(true)}
        onNotice={show}
      />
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
