"use client";

import { useState } from "react";
import { BadgeCheck, Plus, Watch } from "lucide-react";

import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { Pager } from "@/features/platform-admin/components/Pager";
import type { ActiveFilter } from "@/features/platform-admin/devices/api";
import { DeviceModelForm } from "@/features/platform-admin/devices/components/DeviceModelForm";
import { useDeviceModels } from "@/features/platform-admin/devices/hooks";
import type { DeviceModel } from "@/features/platform-admin/devices/types";
import { vitalWords } from "@/features/platform-admin/devices/words";
import { num } from "@/features/platform-admin/components/format";
import { partial } from "@/features/platform-admin/ui/chartData";
import {
  DataTable,
  Figures,
  FilterBar,
  LoadError,
  NoChart,
  Nothing,
  Panel,
  Row,
  RowsWait,
  SearchBox,
  Segments,
  Who,
  type Column,
} from "@/features/platform-admin/ui/parts";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { RankBars, ShareRows } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";

const FILTERS: { value: ActiveFilter; label: string }[] = [
  { value: "true", label: "In use" },
  { value: "false", label: "Retired" },
  { value: "", label: "All" },
];

const nameOf = (m: DeviceModel) => `${m.manufacturer} ${m.model_name}`;

const COLUMNS: Column<DeviceModel>[] = [
  {
    key: "model",
    label: "Model",
    width: "minmax(0, 1.7fr)",
    cell: (m) => (
      <Who
        picture={
          <span className="mc-dot" data-tone={m.is_approved ? "lime" : "soft"}>
            <Watch size={20} strokeWidth={1.9} aria-hidden />
          </span>
        }
        name={m.model_name}
        sub={m.manufacturer}
      />
    ),
  },
  {
    key: "measures",
    label: "Measures",
    width: "minmax(0, 1.6fr)",
    full: true,
    cell: (m) => vitalWords(m.vitals_supported),
  },
  {
    key: "bands",
    label: "Bands and firmware",
    width: "minmax(0, 1.6fr)",
    full: true,
    cell: (m) =>
      [
        `${m.device_count} ${m.device_count === 1 ? "band" : "bands"} registered`,
        m.is_approved
          ? m.validated_firmware && m.validated_firmware.length > 0
            ? `Approved firmware: ${m.validated_firmware.join(", ")}`
            : "Approved for any firmware"
          : null,
      ]
        .filter(Boolean)
        .join(" · "),
  },
  {
    key: "state",
    label: "State",
    width: "190px",
    full: true,
    cell: (m) => (
      <span className="flex flex-wrap gap-1.5">
        {m.is_approved ? (
          <span className="mc-badge mc-badge-stable">
            <BadgeCheck size={14} strokeWidth={2.2} aria-hidden />
            Approved
          </span>
        ) : (
          <span className="mc-badge mc-badge-neutral">Not approved</span>
        )}
        {!m.is_active && (
          <span className="mc-badge mc-badge-medium">Retired</span>
        )}
      </span>
    ),
  },
];

/** Which models hospitals really wear, and how many bands give verified readings. */
function ModelCharts({ rows, total }: { rows: DeviceModel[]; total: number }) {
  const bands = (of: DeviceModel[]) =>
    of.reduce((n, m) => n + m.device_count, 0);
  const approved = rows.filter((m) => m.is_approved);
  const worn = rows
    .filter((m) => m.device_count > 0)
    .sort((a, b) => b.device_count - a.device_count)
    .slice(0, 6);
  return (
    <Row>
      <Panel title="Bands registered" sub={partial(rows.length, total)}>
        <div className="mc-chart-split">
          <Figures
            items={[
              { label: total === 1 ? "model" : "models", value: num(total) },
              { label: "with evidence", value: num(approved.length) },
              { label: "bands in all", value: num(bands(rows)) },
            ]}
          />
          {worn.length === 0 ? (
            <NoChart>No band has been registered with these models.</NoChart>
          ) : (
            <RankBars
              items={worn.map((m) => ({
                key: m.id,
                label: nameOf(m),
                value: m.device_count,
              }))}
              format={num}
            />
          )}
        </div>
      </Panel>
      <Panel title="Bands by evidence">
        <ShareRows
          label="Bands by whether their model has evidence"
          slices={[
            {
              key: "yes",
              label: "Model has evidence",
              tone: "main",
              value: bands(approved),
            },
            {
              key: "no",
              label: "No evidence yet",
              tone: "none",
              value: bands(rows.filter((m) => !m.is_approved)),
            },
          ]}
        />
        <p className="mc-hint" style={{ marginBottom: 0 }}>
          Readings from a model or firmware without evidence are marked
          unverified in the app. The band still works.
        </p>
      </Panel>
    </Row>
  );
}

export default function DeviceModelsPage() {
  const [active, setActive] = useState<ActiveFilter>("true");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const debounced = useDebouncedValue(search, 250);
  const { notice, show, clear } = useDecisionNotice();
  const { data, isPending, isError, error, isPlaceholderData, refetch } =
    useDeviceModels({ is_active: active, search: debounced, page });

  return (
    <>
      <PageHeader title="Band models" />
      <DecisionNotice message={notice} onClose={clear} />

      <FilterBar>
        <Segments
          label="Models"
          options={FILTERS}
          value={active}
          onChange={(value) => {
            setActive(value);
            setPage(1);
          }}
        />
        <SearchBox
          label="Search band models"
          placeholder="Search by maker or model"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
        <button
          type="button"
          className="mc-btn"
          onClick={() => setAdding(true)}
        >
          <Plus size={17} strokeWidth={2.2} aria-hidden />
          Add a model
        </button>
      </FilterBar>

      {isPending ? (
        <Panel>
          <Loader kind="band" label="Looking up the bands" />
        </Panel>
      ) : (
        data &&
        data.results.length > 0 && (
          <ModelCharts rows={data.results} total={data.count} />
        )
      )}

      <Panel
        title="Models hospitals can register"
        count={data?.count}
        sub="A model counts as approved only while evidence for its firmware stands."
        flush
      >
        {isPending ? (
          <RowsWait count={3} />
        ) : isError ? (
          <LoadError
            title="Could not load the band models"
            message={error?.message}
            onRetry={() => void refetch()}
          />
        ) : data.results.length === 0 ? (
          <Nothing
            Icon={Watch}
            title="No band models here"
            text="Add the first make and model hospitals can register."
          />
        ) : (
          <DataTable
            label="Band models"
            columns={COLUMNS}
            rows={data.results}
            keyOf={(m) => m.id}
            hrefOf={(m) => `/platform/device-models/${m.id}`}
            nameOf={nameOf}
            busy={isPlaceholderData}
          />
        )}
      </Panel>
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
