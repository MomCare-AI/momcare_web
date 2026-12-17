"use client";

import { Suspense, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { HospitalPicker } from "@/features/platform-admin/components/HospitalPicker";
import { DecisionModal } from "@/features/platform-admin/components/DecisionModal";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { PlatformPageSkeleton } from "@/features/platform-admin/components/PlatformSkeletons";
import { fmtDateTime } from "@/features/platform-admin/components/format";
import {
  useFeatureCatalogue,
  useHospitalFeatures,
  useSetFeature,
} from "@/features/platform-admin/switches/hooks";
import type {
  FeatureDef,
  HospitalFeature,
} from "@/features/platform-admin/switches/types";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

function Catalogue() {
  const { data, isPending, isError, error } = useFeatureCatalogue();
  const label = (key: string) =>
    data?.results.find((f) => f.key === key)?.label ?? key;

  return (
    <Card style={{ marginBottom: 18 }}>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">Catalogue</h2>
          <p className="mc-card-sub">
            Every feature a hospital can have, and how many have it off. Safety
            features are always on.
          </p>
        </div>
      </CardHeader>
      {isPending ? (
        <CardBody>
          <div className="mc-rows">
            <RowSkeleton count={4} variant="plain" />
          </div>
        </CardBody>
      ) : isError ? (
        <CardBody>
          <div className="mc-alert mc-alert-error" role="alert">
            {error?.message ?? "The catalogue could not be loaded."}
          </div>
        </CardBody>
      ) : (
        <div className="mc-rows">
          {data.results.map((f: FeatureDef) => (
            <div key={f.key} className="mc-row">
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
                  {f.label}
                  {f.locked && (
                    <span className="mc-badge mc-badge-neutral">Always on</span>
                  )}
                </div>
                <div className="mc-row-meta">{f.description}</div>
                {(f.depends_on.length > 0 || f.app_key) && (
                  <div className="mc-row-meta" style={{ marginTop: 4 }}>
                    {f.depends_on.length > 0 && (
                      <>Needs {f.depends_on.map(label).join(", ")}. </>
                    )}
                    {f.app_key && (
                      <>
                        Also needs the app switch &ldquo;{f.app_key}&rdquo; in
                        her app.
                      </>
                    )}
                  </div>
                )}
              </div>
              {!f.locked && (
                <span
                  className={
                    f.hospitals_switched_off > 0
                      ? "mc-badge mc-badge-medium"
                      : "mc-badge mc-badge-stable"
                  }
                >
                  {f.hospitals_switched_off === 0
                    ? "On everywhere"
                    : `Off at ${f.hospitals_switched_off} ${
                        f.hospitals_switched_off === 1
                          ? "hospital"
                          : "hospitals"
                      }`}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function HospitalSwitches({ id, onBack }: { id: string; onBack: () => void }) {
  const { data, isPending, isError, error } = useHospitalFeatures(id);
  const set = useSetFeature(id);
  const { notice, show, clear } = useDecisionNotice();
  const [dialog, setDialog] = useState<{
    feature: HospitalFeature;
    enabled: boolean;
  } | null>(null);

  const label = (key: string) =>
    data?.features.find((f) => f.key === key)?.label ?? key;

  if (isPending) {
    return (
      <div className="mc-rows">
        <RowSkeleton count={4} variant="plain" />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <>
        <div className="mc-alert mc-alert-error" role="alert">
          {error?.message ?? "This hospital's switches could not be loaded."}
        </div>
        <button
          type="button"
          className="mc-btn-ghost"
          style={{ marginTop: 12 }}
          onClick={onBack}
        >
          Choose another hospital
        </button>
      </>
    );
  }

  return (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 12,
          flexWrap: "wrap",
        }}
      >
        <strong>{data.organization_name}</strong>
        <button type="button" className="mc-btn-ghost" onClick={onBack}>
          Choose another hospital
        </button>
      </div>
      <DecisionNotice message={notice} onClose={clear} />
      <div className="mc-rows">
        {data.features.map((f) => {
          const blockedBy = f.depends_on.filter(
            (k) => !data.features.find((x) => x.key === k)?.effective
          );
          return (
            <div key={f.key} className="mc-row">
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
                  {f.label}
                  {f.locked ? (
                    <span className="mc-badge mc-badge-neutral">Always on</span>
                  ) : f.enabled && !f.effective ? (
                    <span className="mc-badge mc-badge-medium">
                      Off: needs {blockedBy.map(label).join(", ")}
                    </span>
                  ) : null}
                </div>
                <div className="mc-row-meta">{f.description}</div>
                {f.changed_at && (
                  <div className="mc-row-meta" style={{ marginTop: 4 }}>
                    Last changed {fmtDateTime(f.changed_at)}
                    {f.changed_by && <> by {f.changed_by}</>}
                    {f.reason && <> · {f.reason}</>}
                  </div>
                )}
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={f.enabled}
                aria-label={f.label}
                disabled={f.locked || set.isPending}
                className={f.enabled ? "mc-btn" : "mc-btn-ghost"}
                onClick={() => setDialog({ feature: f, enabled: !f.enabled })}
              >
                {f.enabled ? "On" : "Off"}
              </button>
            </div>
          );
        })}
      </div>

      {dialog && (
        <DecisionModal
          open
          onClose={() => setDialog(null)}
          title={`${dialog.enabled ? "Switch on" : "Switch off"} ${dialog.feature.label}`}
          subtitle={
            dialog.enabled
              ? `${data.organization_name} gets this feature back.`
              : `${data.organization_name} loses this feature now. They read your reason.`
          }
          fieldLabel="Reason"
          hint={
            dialog.enabled
              ? "Optional. Kept in the activity log."
              : "Required. The hospital reads it, and it is kept in the activity log."
          }
          required={!dialog.enabled}
          confirmLabel={dialog.enabled ? "Switch on" : "Switch off"}
          danger={!dialog.enabled}
          onConfirm={async (reason) => {
            await set.mutateAsync({
              key: dialog.feature.key,
              enabled: dialog.enabled,
              reason,
            });
            show(
              `${dialog.feature.label} switched ${dialog.enabled ? "on" : "off"}.`
            );
          }}
        />
      )}
    </>
  );
}

function Features() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const hospital = params.get("hospital");

  const pick = (id: string | null) =>
    router.replace(id ? `${pathname}?hospital=${id}` : pathname, {
      scroll: false,
    });

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Features</h1>
          <p className="mc-sub">
            Switch optional features on or off for one hospital at a time.
            Safety features (sign-in, readings, risk, alerts, emergencies,
            consents) can never be switched off.
          </p>
        </div>
      </div>
      <Catalogue />
      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">One hospital</h2>
            <p className="mc-card-sub">
              Choose a hospital to see and change its switches.
            </p>
          </div>
        </CardHeader>
        <CardBody>
          {hospital ? (
            <HospitalSwitches id={hospital} onBack={() => pick(null)} />
          ) : (
            <HospitalPicker
              onPick={(h) => pick(h.id)}
              emptyText="Only approved or suspended hospitals have switches."
            />
          )}
        </CardBody>
      </Card>
    </>
  );
}

export default function FeaturesPage() {
  return (
    <Suspense fallback={<PlatformPageSkeleton />}>
      <Features />
    </Suspense>
  );
}
