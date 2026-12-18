"use client";

import { ClipboardList, PenLine } from "lucide-react";
import { useState } from "react";

import { useLocations } from "@/features/locations/hooks/useLocations";
import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useHandovers } from "../hooks";
import type { Handover, HandoverFilters } from "../types";
import {
  FEATURE_OFF_TEXT,
  HANDOVER_STATUS_BADGE,
  HANDOVER_STATUS_LABEL,
  isFeatureOff,
} from "../words";
import { HandoverDetailModal } from "./HandoverDetailModal";
import { HandoverEditorModal } from "./HandoverEditorModal";
import { SelectField } from "@/shared/ui/SelectField";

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

  const open = handovers.data?.results.find((h) => h.id === openId);

  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-end gap-2.5">
        <div>
          <label className="mc-label" htmlFor="ho-mine">
            Which handovers
          </label>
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
        </div>
        <div>
          <label className="mc-label" htmlFor="ho-status">
            Status
          </label>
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
        </div>
        {myStaffId !== null && (
          <div style={{ marginLeft: "auto" }}>
            <button
              type="button"
              className="mc-btn"
              onClick={() => setEditor({})}
            >
              <PenLine size={15} strokeWidth={2.1} aria-hidden="true" />
              Write a handover
            </button>
          </div>
        )}
      </div>

      {handovers.isPending ? (
        <RowSkeleton count={3} />
      ) : handovers.isError ? (
        <p className="mc-alert mc-alert-error" role="alert">
          {handovers.error instanceof Error
            ? handovers.error.message
            : "Could not load the handovers."}
        </p>
      ) : handovers.data.results.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={<ClipboardList size={20} strokeWidth={1.9} aria-hidden />}
              title="No handovers"
              text="Nothing has been handed over yet, or none matches these filters."
            />
          </CardBody>
        </Card>
      ) : (
        <Card>
          <div className="mc-rows">
            {handovers.data.results.map((h) => (
              <article
                key={h.id}
                className="mc-row"
                aria-label={`Handover ending ${formatZoned(h.shift_end, zoneOf(h.location?.id))}`}
              >
                <div className="mc-main">
                  <div className="mc-title tabular-nums">
                    {formatZoned(h.shift_start, zoneOf(h.location?.id))} to{" "}
                    {formatZoned(h.shift_end, zoneOf(h.location?.id))}{" "}
                    <span
                      className={`mc-badge ${HANDOVER_STATUS_BADGE[h.status]}`}
                    >
                      {HANDOVER_STATUS_LABEL[h.status]}
                    </span>
                  </div>
                  <div className="mc-meta">
                    {h.location?.name ?? "—"} · from{" "}
                    {h.from_staff?.name ?? "a former staff member"} to{" "}
                    {h.to_staff
                      ? h.to_staff.name
                      : "whoever takes the next shift"}{" "}
                    · {h.item_count ?? 0} patient{h.item_count === 1 ? "" : "s"}
                  </div>
                </div>
                <button
                  type="button"
                  className="mc-btn-ghost mc-btn-sm"
                  onClick={() => setOpenId(h.id)}
                >
                  Open
                </button>
              </article>
            ))}
          </div>
          {handovers.data.total_pages > 1 && (
            <div className="border-t border-[var(--c-border-soft)] px-5 pb-3.5">
              <Pager
                page={handovers.data.page}
                totalPages={handovers.data.total_pages}
                count={handovers.data.count}
                onPage={(page) => setFilters((p) => ({ ...p, page }))}
              />
            </div>
          )}
        </Card>
      )}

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
