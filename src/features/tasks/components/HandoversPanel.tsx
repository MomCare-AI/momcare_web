"use client";

import { ClipboardList, PenLine, UsersRound } from "lucide-react";
import { useState } from "react";

import { Figures, Filter, Panel, Split } from "@/features/daily-work/parts";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { Pager } from "@/features/platform-admin/components/Pager";
import { Face } from "@/shared/faces/Face";
import { formatZoned } from "@/shared/lib/zoned";
import { AxisBars, ShareRows } from "@/shared/ui/charts";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { SelectField } from "@/shared/ui/SelectField";
import { Switch } from "@/shared/ui/Switch";

import { handoverDays } from "../charts";
import { useHandovers } from "../hooks";
import type { Handover, HandoverFilters, HandoverSummary } from "../types";
import {
  FEATURE_OFF_TEXT,
  HANDOVER_STATUS_BADGE,
  HANDOVER_STATUS_LABEL,
  isFeatureOff,
} from "../words";
import { HandoverDetailModal } from "./HandoverDetailModal";
import { HandoverEditorModal } from "./HandoverEditorModal";
import s from "./tasks.module.css";

const RANGES = [
  { value: "7", label: "7 days" },
  { value: "14", label: "14 days" },
  { value: "30", label: "30 days" },
];

/** Shift handovers: the ones you wrote, the ones addressed to you, and every other your branches can read. */
export function HandoversPanel({
  myStaffId,
  hospitalZone,
}: {
  /** Null for a login with no staff record: it can read and acknowledge, not write. */
  myStaffId: string | null;
  hospitalZone: string | null;
}) {
  const [filters, setFilters] = useState<HandoverFilters>({
    mine: "",
    status: "",
    page: 1,
  });
  const [range, setRange] = useState("14");
  const [openId, setOpenId] = useState<string | null>(null);
  const [editor, setEditor] = useState<{ handover?: Handover } | null>(null);
  const handovers = useHandovers(filters);
  const locations = useLocations();
  const zoneOf = (locationId: string | undefined) =>
    (locations.data?.results ?? []).find((l) => l.id === locationId)
      ?.timezone || hospitalZone;
  const filter = <K extends keyof HandoverFilters>(
    k: K,
    v: HandoverFilters[K]
  ) => setFilters((p) => ({ ...p, [k]: v, page: 1 }));

  if (isFeatureOff(handovers.error))
    return <p className="mc-alert mc-alert-notice">{FEATURE_OFF_TEXT}</p>;

  const rows = handovers.data?.results ?? [];
  const open = rows.find((h) => h.id === openId);
  const count = (status: HandoverSummary["status"]) =>
    rows.filter((h) => h.status === status).length;
  const bars = handoverDays(rows, hospitalZone, Number(range));
  const handedOver = bars.reduce(
    (n, bar) => n + bar.parts.reduce((m, p) => m + p.value, 0),
    0
  );
  const partial =
    handovers.data && handovers.data.count > rows.length
      ? `This page: ${rows.length} of ${handovers.data.count}`
      : undefined;

  return (
    <>
      {rows.length > 0 && (
        <Split>
          <Panel
            className={s.quietFigs}
            title="Patients handed over"
            note={partial}
            aside={
              <Switch
                label="Time range"
                options={RANGES}
                value={range}
                onChange={setRange}
              />
            }
          >
            <Figures
              items={[
                { label: `Patients in ${range} days`, value: handedOver },
                {
                  label: "Shifts",
                  value: rows.filter((h) =>
                    bars.some(
                      (b) =>
                        b.key ===
                        new Intl.DateTimeFormat("en-CA", {
                          timeZone: hospitalZone ?? undefined,
                        }).format(new Date(h.shift_end))
                    )
                  ).length,
                },
                {
                  label: "Not read yet",
                  value: count("submitted"),
                  tone: count("submitted") > 0 ? "medium" : undefined,
                },
              ]}
            />
            <AxisBars
              key={range}
              label={`Patients handed over per day, last ${range} days`}
              yLabel="Patients"
              xLabel="Day the shift ended"
              height={186}
              bars={bars}
              series={[
                { key: "draft", label: "Not sent", tone: "none" },
                { key: "submitted", label: "Sent", tone: "soft" },
                { key: "acknowledged", label: "Read", tone: "main" },
              ]}
            />
          </Panel>
          <Panel className={s.quietFigs} title="By status" note={partial}>
            <ShareRows
              label="Handovers by status"
              slices={[
                {
                  key: "submitted",
                  label: "Waiting to be read",
                  value: count("submitted"),
                  tone: "soft",
                },
                {
                  key: "acknowledged",
                  label: "Read by the next shift",
                  value: count("acknowledged"),
                  tone: "main",
                },
                {
                  key: "draft",
                  label: "Still being written",
                  value: count("draft"),
                  tone: "none",
                },
              ]}
            />
          </Panel>
        </Split>
      )}

      <Panel
        flush
        title="Shift handovers"
        count={handovers.data?.count}
        aside={
          <>
            <Filter label="Which handovers" htmlFor="ho-mine">
              <SelectField
                id="ho-mine"
                className="mc-input"
                value={filters.mine}
                onChange={(e) =>
                  filter("mine", e.target.value as HandoverFilters["mine"])
                }
              >
                <option value="">All I can read</option>
                <option value="given">Written by me</option>
                <option value="received">Addressed to me</option>
              </SelectField>
            </Filter>
            <Filter label="Status" htmlFor="ho-status">
              <SelectField
                id="ho-status"
                className="mc-input"
                value={filters.status}
                onChange={(e) =>
                  filter("status", e.target.value as HandoverFilters["status"])
                }
              >
                <option value="">Every status</option>
                <option value="draft">Draft</option>
                <option value="submitted">Waiting to be acknowledged</option>
                <option value="acknowledged">Acknowledged</option>
              </SelectField>
            </Filter>
            {myStaffId !== null && (
              <button
                type="button"
                className="mc-btn"
                onClick={() => setEditor({})}
              >
                <PenLine size={17} strokeWidth={1.9} aria-hidden="true" />
                Write a handover
              </button>
            )}
          </>
        }
      >
        {handovers.isPending ? (
          <RowSkeleton count={4} variant="plain" />
        ) : handovers.isError ? (
          <div style={{ padding: "0 24px 8px" }}>
            <p className="mc-alert mc-alert-error" role="alert">
              {handovers.error instanceof Error
                ? handovers.error.message
                : "Could not load the handovers."}
            </p>
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<ClipboardList size={20} strokeWidth={1.9} aria-hidden />}
            title="No handovers"
            text="Nothing has been handed over yet, or none matches these filters."
          />
        ) : (
          <>
            {rows.map((h) => (
              <article
                key={h.id}
                className={s.handover}
                aria-label={`Handover ending ${formatZoned(h.shift_end, zoneOf(h.location?.id))}`}
              >
                <div className={s.pass}>
                  <span className={s.pair} aria-hidden>
                    {h.from_staff ? (
                      <Face kind="staff" id={h.from_staff.user_id} size={46} />
                    ) : (
                      <span className={s.anyone}>
                        <UsersRound size={19} strokeWidth={1.9} />
                      </span>
                    )}
                    {h.to_staff ? (
                      <Face kind="staff" id={h.to_staff.user_id} size={46} />
                    ) : (
                      <span className={s.anyone}>
                        <UsersRound size={19} strokeWidth={1.9} />
                      </span>
                    )}
                  </span>
                  <div className={s.shift}>
                    {formatZoned(h.shift_start, zoneOf(h.location?.id))} to{" "}
                    {formatZoned(h.shift_end, zoneOf(h.location?.id))}
                  </div>
                </div>
                <div className={s.line}>
                  {h.location?.name ?? "—"} · from{" "}
                  {h.from_staff?.name ?? "a former staff member"} to{" "}
                  {h.to_staff
                    ? h.to_staff.name
                    : "whoever takes the next shift"}{" "}
                  · {h.item_count ?? 0} patient{h.item_count === 1 ? "" : "s"}
                </div>
                <span className={`mc-badge ${HANDOVER_STATUS_BADGE[h.status]}`}>
                  {HANDOVER_STATUS_LABEL[h.status]}
                </span>
                <button
                  type="button"
                  className="mc-btn-ghost mc-btn-sm"
                  onClick={() => setOpenId(h.id)}
                >
                  Open
                </button>
              </article>
            ))}
            {handovers.data.total_pages > 1 && (
              <div className={s.pages}>
                <Pager
                  page={handovers.data.page}
                  totalPages={handovers.data.total_pages}
                  count={handovers.data.count}
                  onPage={(page) => setFilters((p) => ({ ...p, page }))}
                />
              </div>
            )}
          </>
        )}
      </Panel>

      {openId && !editor && (
        <HandoverDetailModal
          id={openId}
          myStaffId={myStaffId}
          zone={zoneOf(open?.location?.id)}
          onClose={() => setOpenId(null)}
          onEdit={(h) => setEditor({ handover: h })}
        />
      )}
      {editor && (
        <HandoverEditorModal
          handover={editor.handover}
          myStaffId={myStaffId}
          hospitalZone={hospitalZone}
          onClose={() => setEditor(null)}
          onSaved={(h) => {
            setEditor(null);
            setOpenId(h.id);
          }}
        />
      )}
    </>
  );
}
