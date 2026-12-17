"use client";

import { useState } from "react";

import { ComplianceTabs } from "@/features/platform-admin/compliance/components/ComplianceTabs";
import { useConsentCounts } from "@/features/platform-admin/compliance/hooks";
import { HospitalPicker } from "@/features/platform-admin/components/HospitalPicker";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

const num = (n: number) => n.toLocaleString("en-US");

/** Current consent answers by purpose, for the platform or one hospital. Counts only: never whose. */
export function ConsentCounts() {
  const [hospital, setHospital] = useState<{ id: string; name: string } | null>(
    null
  );
  const [choosing, setChoosing] = useState(false);
  const { data, isPending, isError, error } = useConsentCounts(
    hospital?.id ?? ""
  );

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Compliance</h1>
          <p className="mc-sub">
            How many women have agreed to, or withdrawn from, each use of their
            data. The console never shows whose consent it is: a
            hospital&rsquo;s administrator exports the per-patient report for
            their own hospital.
          </p>
        </div>
      </div>
      <ComplianceTabs />

      <div
        style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
          marginBottom: 16,
        }}
      >
        <strong>{hospital ? hospital.name : "All hospitals"}</strong>
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          onClick={() => setChoosing((c) => !c)}
        >
          {choosing ? "Cancel" : "Choose one hospital"}
        </button>
        {hospital && (
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={() => setHospital(null)}
          >
            All hospitals
          </button>
        )}
      </div>
      {choosing && (
        <Card style={{ marginBottom: 16 }}>
          <CardBody>
            <HospitalPicker
              onPick={(h) => {
                setHospital(h);
                setChoosing(false);
              }}
            />
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Current answers</h2>
            <p className="mc-card-sub">
              The latest answer per woman and purpose. Every change is kept as
              an event. A woman never asked is not counted: never asked means
              no.
            </p>
          </div>
        </CardHeader>
        {isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={5} variant="plain" />
            </div>
          </CardBody>
        ) : isError ? (
          <CardBody>
            <EmptyState
              title="Could not load the consent counts"
              text={error?.message ?? "Try again in a moment."}
            />
          </CardBody>
        ) : (
          <div className="mc-rows">
            {data.purposes.map((p) => (
              <div key={p.purpose} className="mc-row">
                <div className="mc-row-main">
                  <div className="mc-row-title">{p.label}</div>
                  {p.recorded_before_enrolment !== null && (
                    <div className="mc-row-meta">
                      {num(p.recorded_before_enrolment)} answered before joining
                      a hospital
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <span className="mc-badge mc-badge-stable">
                    {num(p.granted)} granted
                  </span>
                  <span className="mc-badge mc-badge-neutral">
                    {num(p.withdrawn)} withdrawn
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
