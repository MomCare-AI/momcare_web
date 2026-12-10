"use client";

import { useState } from "react";
import Link from "next/link";

import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { Pager } from "@/features/platform-admin/components/Pager";
import type { ActiveFilter } from "@/features/platform-admin/devices/api";
import { DeviceModelForm } from "@/features/platform-admin/devices/components/DeviceModelForm";
import { useDeviceModels } from "@/features/platform-admin/devices/hooks";
import { vitalWords } from "@/features/platform-admin/devices/words";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { TagChip } from "@/shared/ui/TagChip";

const FILTERS: { value: ActiveFilter; label: string }[] = [
  { value: "true", label: "In use" },
  { value: "false", label: "Retired" },
  { value: "", label: "All" },
];

export default function DeviceModelsPage() {
  const [active, setActive] = useState<ActiveFilter>("true");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const debounced = useDebouncedValue(search, 250);
  const { notice, show, clear } = useDecisionNotice();
  const { data, isPending, isError, error, isPlaceholderData } =
    useDeviceModels({ is_active: active, search: debounced, page });

  return (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1 className="mc-h1">Band models</h1>
          <p className="mc-sub" style={{ marginBottom: 18 }}>
            The bands hospitals can register. A model counts as approved only
            while evidence for its firmware stands; until then its readings are
            marked unverified in the app, but the band still works.
          </p>
        </div>
        <button
          type="button"
          className="mc-btn"
          onClick={() => setAdding(true)}
        >
          Add a model
        </button>
      </div>
      <DecisionNotice message={notice} onClose={clear} />

      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        {FILTERS.map((f) => (
          <TagChip
            key={f.label}
            label={f.label}
            active={active === f.value}
            onClick={() => {
              setActive(f.value);
              setPage(1);
            }}
          />
        ))}
        <input
          maxLength={100}
          type="search"
          className="mc-input"
          style={{ maxWidth: 300 }}
          placeholder="Search by maker or model"
          aria-label="Search band models"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      <Card>
        {isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={4} variant="plain" />
            </div>
          </CardBody>
        ) : isError ? (
          <CardBody>
            <EmptyState
              title="Could not load the band models"
              text={error?.message ?? "Try again in a moment."}
            />
          </CardBody>
        ) : data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              title="No band models here"
              text="Add the first make and model hospitals can register."
            />
          </CardBody>
        ) : (
          <div
            className="mc-rows"
            aria-busy={isPlaceholderData}
            style={{ opacity: isPlaceholderData ? 0.55 : 1 }}
          >
            {data.results.map((m) => (
              <Link
                key={m.id}
                href={`/platform/device-models/${m.id}`}
                className="mc-row"
                aria-label={`${m.manufacturer} ${m.model_name}`}
              >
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
                    {m.manufacturer} {m.model_name}
                    {m.is_approved ? (
                      <span className="mc-badge mc-badge-stable">Approved</span>
                    ) : (
                      <span className="mc-badge mc-badge-neutral">
                        Not approved
                      </span>
                    )}
                    {!m.is_active && (
                      <span className="mc-badge mc-badge-medium">Retired</span>
                    )}
                  </div>
                  <div className="mc-row-meta">
                    {vitalWords(m.vitals_supported)}
                  </div>
                  <div className="mc-row-meta" style={{ marginTop: 4 }}>
                    {m.device_count} {m.device_count === 1 ? "band" : "bands"}{" "}
                    registered
                    {m.is_approved && (
                      <>
                        {" · "}
                        {m.validated_firmware && m.validated_firmware.length > 0
                          ? `Approved firmware: ${m.validated_firmware.join(", ")}`
                          : "Approved for any firmware"}
                      </>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
      {data && (
        <Pager
          page={data.page}
          totalPages={data.total_pages}
          count={data.count}
          onPage={setPage}
          busy={isPlaceholderData}
        />
      )}

      {adding && (
        <DeviceModelForm
          onClose={() => setAdding(false)}
          onSaved={(m) => {
            setAdding(false);
            show(
              `${m.manufacturer} ${m.model_name} added. Open it to approve a firmware with evidence.`
            );
          }}
        />
      )}
    </>
  );
}
