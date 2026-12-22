"use client";

import { Suspense, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftRight, Blocks, Lock } from "lucide-react";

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
import s from "@/features/platform-admin/ui/lines.module.css";
import {
  LoadError,
  NoChart,
  OrgDot,
  Panel,
  Row,
  RowsWait,
  Who,
} from "@/features/platform-admin/ui/parts";
import { Toggle } from "@/features/platform-admin/ui/Toggle";
import { RankBars, ShareRows } from "@/shared/ui/charts";
import { PageHeader } from "@/shared/ui/PageHeader";

/** Which features are off somewhere, and at how many hospitals. */
function OffChart({ features }: { features: FeatureDef[] }) {
  const own = features.filter((f) => !f.locked);
  const off = own
    .filter((f) => f.hospitals_switched_off > 0)
    .sort((a, b) => b.hospitals_switched_off - a.hospitals_switched_off);
  return (
    <Panel title="Switched off at">
      <ShareRows
        label="Features by state"
        slices={[
          {
            key: "on",
            label: "On everywhere",
            value: own.length - off.length,
            tone: "main",
          },
          {
            key: "off",
            label: "Off somewhere",
            value: off.length,
            tone: "medium",
          },
          {
            key: "locked",
            label: "Always on",
            value: features.length - own.length,
            tone: "ink",
          },
        ]}
      />
      <h3 className={s.subhead}>Hospitals with it off</h3>
      {off.length === 0 ? (
        <NoChart>Every feature is on at every hospital.</NoChart>
      ) : (
        <div role="group" aria-label="Hospitals with each feature off">
          <RankBars
            items={off.slice(0, 7).map((f) => ({
              key: f.key,
              label: f.label,
              value: f.hospitals_switched_off,
            }))}
          />
        </div>
      )}
    </Panel>
  );
}

function FeatureLine({
  f,
  label,
}: {
  f: FeatureDef;
  label: (key: string) => string;
}) {
  return (
    <li>
      <span
        className="mc-dot"
        data-tone={
          f.locked ? "ink" : f.hospitals_switched_off > 0 ? "medium" : "soft"
        }
      >
        {f.locked ? (
          <Lock size={17} strokeWidth={2} aria-hidden />
        ) : (
          <Blocks size={18} strokeWidth={1.9} aria-hidden />
        )}
      </span>
      <div className={s.text}>
        <p className={s.name}>{f.label}</p>
        <p className={s.about}>{f.description}</p>
        {(f.depends_on.length > 0 || f.app_key) && (
          <p className={s.about}>
            {f.depends_on.length > 0 && (
              <>Needs {f.depends_on.map(label).join(", ")}. </>
            )}
            {f.app_key && (
              <>
                Also needs the app switch &ldquo;{f.app_key}&rdquo; in her app.
              </>
            )}
          </p>
        )}
      </div>
      {!f.locked && (
        <span className={s.end}>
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
                  f.hospitals_switched_off === 1 ? "hospital" : "hospitals"
                }`}
          </span>
        </span>
      )}
    </li>
  );
}

/**
 * Every feature: the ones a hospital can have off, and the safety ones that
 * never are. Without a chosen hospital the picker sits beside the chart.
 */
function Catalogue({ picker }: { picker: ReactNode }) {
  const { data, isPending, isError, error, refetch } = useFeatureCatalogue();
  const label = (key: string) =>
    data?.results.find((f) => f.key === key)?.label ?? key;
  const own = data?.results.filter((f) => !f.locked) ?? [];
  const locked = data?.results.filter((f) => f.locked) ?? [];

  if (isPending || isError) {
    const waiting = (
      <Panel title="Every feature" flush>
        {isPending ? (
          <RowsWait count={4} />
        ) : (
          <LoadError
            title="Could not load the catalogue"
            message={error?.message}
            onRetry={() => void refetch()}
          />
        )}
      </Panel>
    );
    return picker ? (
      <Row>
        {picker}
        {waiting}
      </Row>
    ) : (
      waiting
    );
  }

  const chart = <OffChart features={data.results} />;
  const alwaysOn = (
    <Panel
      title="Always on"
      count={locked.length}
      sub="Safety features (sign-in, readings, risk, alerts, emergencies, consents) can never be switched off."
      flush
    >
      <ul
        className={`${s.lines} ${s.cols}`}
        aria-label="Features that are always on"
      >
        {locked.map((f) => (
          <FeatureLine key={f.key} f={f} label={label} />
        ))}
      </ul>
    </Panel>
  );

  return (
    <>
      {picker && (
        <Row>
          {picker}
          {chart}
        </Row>
      )}
      <Panel
        title="Can be switched off"
        count={own.length}
        sub="One hospital at a time. Her app follows the hospital's switch."
        flush
      >
        <ul className={s.lines} aria-label="Features that can be switched off">
          {own.map((f) => (
            <FeatureLine key={f.key} f={f} label={label} />
          ))}
        </ul>
      </Panel>
      {picker ? (
        alwaysOn
      ) : (
        <Row>
          {alwaysOn}
          {chart}
        </Row>
      )}
    </>
  );
}

function HospitalSwitches({ id, onBack }: { id: string; onBack: () => void }) {
  const { data, isPending, isError, error, refetch } = useHospitalFeatures(id);
  const set = useSetFeature(id);
  const { notice, show, clear } = useDecisionNotice();
  const [dialog, setDialog] = useState<{
    feature: HospitalFeature;
    enabled: boolean;
  } | null>(null);

  const label = (key: string) =>
    data?.features.find((f) => f.key === key)?.label ?? key;

  const another = (
    <button type="button" className="mc-btn-ghost" onClick={onBack}>
      <ArrowLeftRight size={16} strokeWidth={2} aria-hidden />
      Choose another hospital
    </button>
  );

  if (isPending) {
    return (
      <Panel title="One hospital" tools={another} flush>
        <RowsWait count={4} />
      </Panel>
    );
  }
  if (isError || !data) {
    return (
      <Panel title="One hospital" tools={another}>
        <LoadError
          title="Could not load this hospital's switches"
          message={error?.message}
          onRetry={() => void refetch()}
        />
      </Panel>
    );
  }

  return (
    <>
      <DecisionNotice message={notice} onClose={clear} />
      <Panel
        title={
          <Who
            picture={<OrgDot type="hospital" />}
            name={data.organization_name}
            sub={`${data.features.filter((f) => f.effective).length} of ${data.features.length} features on`}
          />
        }
        tools={another}
        flush
      >
        <ul
          className={`${s.lines} ${s.cols}`}
          aria-label="This hospital's switches"
        >
          {data.features.map((f) => {
            const blockedBy = f.depends_on.filter(
              (k) => !data.features.find((x) => x.key === k)?.effective
            );
            return (
              <li key={f.key}>
                <div className={s.text}>
                  <p className={s.name}>
                    {f.label}
                    {f.locked ? (
                      <span className="mc-badge mc-badge-neutral">
                        Always on
                      </span>
                    ) : f.enabled && !f.effective ? (
                      <span className="mc-badge mc-badge-medium">
                        Off: needs {blockedBy.map(label).join(", ")}
                      </span>
                    ) : null}
                  </p>
                  <p className={s.about}>{f.description}</p>
                  {f.changed_at && (
                    <p className={s.about}>
                      Last changed {fmtDateTime(f.changed_at)}
                      {f.changed_by && <> by {f.changed_by}</>}
                      {f.reason && <> · {f.reason}</>}
                    </p>
                  )}
                </div>
                <Toggle
                  label={f.label}
                  on={f.enabled}
                  disabled={f.locked || set.isPending}
                  onClick={() => setDialog({ feature: f, enabled: !f.enabled })}
                />
              </li>
            );
          })}
        </ul>
      </Panel>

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
      <PageHeader title="Features" />
      {hospital && <HospitalSwitches id={hospital} onBack={() => pick(null)} />}
      <Catalogue
        picker={
          hospital ? null : (
            <Panel
              title="One hospital"
              sub="Choose a hospital to see and change its switches."
            >
              <HospitalPicker
                onPick={(h) => pick(h.id)}
                emptyText="Only approved or suspended hospitals have switches."
              />
            </Panel>
          )
        }
      />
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
