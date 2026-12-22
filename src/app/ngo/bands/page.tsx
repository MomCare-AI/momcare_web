"use client";

import { useState } from "react";
import { CheckCheck, Plus, SearchX, Watch, X } from "lucide-react";

import { AddBandsDialog } from "@/features/ngo/components/AddBandsDialog";
import { BandDrawer } from "@/features/ngo/components/BandDrawer";
import {
  bandChart,
  bandTrouble,
  isPicked,
  pickWords,
  type BandPick,
  type BandView,
} from "@/features/ngo/components/bandGroups";
import {
  BAND_NEEDS_LOOK,
  BAND_ORDER,
  BAND_STATUS,
} from "@/features/ngo/components/bandStatus";
import {
  Card,
  Choices,
  Dot,
  Empty,
  EmptyRow,
  Figures,
  Item,
  Meter,
  SearchBox,
  TableCard,
  useSteps,
} from "@/features/ngo/components/blocks";
import {
  ListSkeleton,
  TableRowsSkeleton,
} from "@/features/ngo/components/NgoSkeletons";
import {
  ErrorNote,
  PageHeader,
  Pill,
  btnPrimary,
  btnSmall,
  field,
} from "@/features/ngo/components/ui";
import { useNgoBands } from "@/features/ngo/hooks/useNgoBands";
import type { BandStatus, NgoBand } from "@/features/ngo/types";
import { Loader } from "@/shared/ui/Loader";
import { SelectField } from "@/shared/ui/SelectField";
import { AxisBars } from "@/shared/ui/charts";

const X_NAME: Record<BandView, string> = {
  status: "Status now",
  battery: "Battery level",
  batch: "Batch",
};

export default function NgoBandsPage() {
  const { data, isLoading, error } = useNgoBands();
  const [query, setQuery] = useState("");
  const [pick, setPick] = useState<BandPick | null>(null);
  const [view, setView] = useState<BandView>("status");
  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const rows = data?.filter(
    (b) =>
      isPicked(b, pick) &&
      (!q ||
        b.serial.toLowerCase().includes(q) ||
        (b.holderName ?? "").toLowerCase().includes(q))
  );
  const steps = useSteps(rows);
  // Derived from live data so the drawer reflects each action immediately.
  const selected = data?.find((b) => b.id === selectedId) ?? null;
  const trouble = data
    ?.filter((b) => BAND_NEEDS_LOOK.includes(b.status))
    .sort(
      (a, b) =>
        BAND_NEEDS_LOOK.indexOf(a.status) - BAND_NEEDS_LOOK.indexOf(b.status)
    );

  return (
    <div className="ngo-stack">
      <PageHeader
        title="Bands"
        subtitle="Your NGO's own health bands. Status only, no health readings."
        action={
          <button
            type="button"
            onClick={() => setAdding(true)}
            className={btnPrimary}
          >
            <Plus size={17} strokeWidth={1.9} aria-hidden />
            Add bands
          </button>
        }
      />
      <ErrorNote error={error} />

      {!error && (
        <div className="ngo-split">
          <Card
            title={`Bands by ${view === "battery" ? "battery level" : view}`}
            tools={
              <Choices
                size="sm"
                label="Count the bands by"
                value={view}
                onChange={(v) => {
                  setView(v);
                  setPick(null);
                }}
                options={[
                  { value: "status", label: "Status" },
                  { value: "battery", label: "Battery" },
                  { value: "batch", label: "Batch" },
                ]}
              />
            }
          >
            {!data ? (
              <Loader kind="band" size="sm" label="Loading" />
            ) : data.length === 0 ? (
              <Empty
                icon={Watch}
                title="No bands yet"
                text="Add your first bands and they are counted here."
              />
            ) : (
              <BandChart
                bands={data}
                view={view}
                picked={pick?.view === view ? pick.key : null}
                onPick={(key) =>
                  setPick(
                    pick?.view === view && pick.key === key
                      ? null
                      : { view, key }
                  )
                }
              />
            )}
          </Card>

          <Card title="Need a look" count={trouble?.length || undefined}>
            {!trouble ? (
              !error && <ListSkeleton rows={4} />
            ) : trouble.length === 0 ? (
              <Empty
                icon={CheckCheck}
                tone="lime"
                title="Every band is fine"
                text="A band that goes quiet, runs low or is called back shows here."
              />
            ) : (
              <ul className="ngo-list ngo-scroll">
                {trouble.map((b) => {
                  const s = BAND_STATUS[b.status];
                  return (
                    <Item
                      key={b.id}
                      onClick={() => setSelectedId(b.id)}
                      label={`Open ${b.serial}, ${s.label}`}
                      lead={<Dot icon={s.Icon} tone={s.dot} size={19} />}
                      title={b.holderName ?? b.hospitalName ?? b.serial}
                      sub={`${b.serial} · ${bandTrouble(b)}`}
                      end={<Pill tone={s.pill}>{s.label}</Pill>}
                    />
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      )}

      {!error && (
        <TableCard
          title="All bands"
          count={rows?.length}
          more={steps.more}
          tools={
            <>
              {pick && pick.view !== "status" && (
                <button
                  type="button"
                  className={btnSmall}
                  onClick={() => setPick(null)}
                >
                  {pickWords(pick)}
                  <X size={15} strokeWidth={1.9} aria-label="Show all" />
                </button>
              )}
              <SearchBox
                value={query}
                onChange={setQuery}
                label="Search bands"
                placeholder="Search serial or holder"
              />
              <div className="ngo-select">
                <SelectField
                  value={pick?.view === "status" ? pick.key : "all"}
                  onChange={(e) =>
                    setPick(
                      e.target.value === "all"
                        ? null
                        : { view: "status", key: e.target.value }
                    )
                  }
                  aria-label="Filter by status"
                  className={field}
                >
                  <option value="all">All statuses</option>
                  {BAND_ORDER.map((s: BandStatus) => (
                    <option key={s} value={s}>
                      {BAND_STATUS[s].label}
                    </option>
                  ))}
                </SelectField>
              </div>
            </>
          }
        >
          <thead>
            <tr>
              <th>Serial</th>
              <th>Batch</th>
              <th>Status</th>
              <th>Battery</th>
              <th>Held by</th>
              <th>Hospital</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && <TableRowsSkeleton cols={6} />}
            {rows?.length === 0 && (
              <EmptyRow
                cols={6}
                icon={data?.length ? SearchX : Watch}
                title="No bands match."
                text={
                  data?.length
                    ? "Try another status, or clear the search."
                    : "Your NGO has no bands yet. Add some to start lending."
                }
              />
            )}
            {steps.rows?.map((b) => (
              <BandRow key={b.id} band={b} onOpen={() => setSelectedId(b.id)} />
            ))}
          </tbody>
        </TableCard>
      )}

      {adding && <AddBandsDialog onClose={() => setAdding(false)} />}
      {selected && (
        <BandDrawer
          key={selected.id}
          band={selected}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}

function BandChart({
  bands,
  view,
  picked,
  onPick,
}: {
  bands: NgoBand[];
  view: BandView;
  picked: string | null;
  onPick: (key: string) => void;
}) {
  const { bars, series } = bandChart(bands, view);
  const count = (test: (b: NgoBand) => boolean) => bands.filter(test).length;
  const known = bands.flatMap((b) =>
    b.batteryPercent === null ? [] : [b.batteryPercent]
  );
  const figures =
    view === "battery"
      ? [
          {
            label: "average level",
            value: known.length
              ? Math.round(known.reduce((n, p) => n + p, 0) / known.length)
              : "—",
            unit: known.length ? "%" : undefined,
          },
          { label: "under 20%", value: known.filter((p) => p < 20).length },
          { label: "no level sent yet", value: bands.length - known.length },
        ]
      : [
          { label: "bands in all", value: bands.length },
          {
            label: "ready to lend",
            value: count((b) => b.status === "in_stock"),
          },
          view === "batch"
            ? { label: "batches", value: bars.length }
            : {
                label: "need a look",
                value: count((b) => BAND_NEEDS_LOOK.includes(b.status)),
              },
        ];
  return (
    <div className="ngo-plot">
      <Figures items={figures} />
      <AxisBars
        label={`Bands by ${view}`}
        yLabel="Bands"
        xLabel={X_NAME[view]}
        legend={view === "batch"}
        height={236}
        bars={bars}
        series={series}
        picked={picked}
        onPick={onPick}
      />
    </div>
  );
}

function BandRow({ band: b, onOpen }: { band: NgoBand; onOpen: () => void }) {
  const s = BAND_STATUS[b.status];
  return (
    <tr onClick={onOpen} className="ngo-rowlink">
      <td>
        <span className="ngo-who">
          <Dot icon={s.Icon} tone={s.dot} size={18} />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
            className="ngo-namebtn"
          >
            {b.serial}
          </button>
        </span>
      </td>
      <td>{b.batch}</td>
      <td>
        <Pill tone={s.pill}>{s.label}</Pill>
      </td>
      <td>
        {b.batteryPercent === null ? (
          "—"
        ) : (
          <span className="ngo-battery">
            <Meter
              value={b.batteryPercent}
              tone={b.batteryPercent < 20 ? "medium" : "main"}
              label={`Battery ${b.batteryPercent} percent`}
            />
            {b.batteryPercent}%
          </span>
        )}
      </td>
      <td>{b.holderName ?? "—"}</td>
      <td>{b.hospitalName ?? "—"}</td>
    </tr>
  );
}
