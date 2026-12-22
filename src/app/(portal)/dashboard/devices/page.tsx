"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleAlert, Plus, Watch, Wifi, WifiOff, X } from "lucide-react";

import {
  bandBucket,
  groupOf,
  statusSlices,
  type StockGroup,
} from "@/features/device-inventory/bandCharts";
import {
  BandPicture,
  Battery,
} from "@/features/device-inventory/components/BandParts";
import {
  BandsOverview,
  type BandPick,
} from "@/features/device-inventory/components/BandsOverview";
import { DeviceActions } from "@/features/device-inventory/components/DeviceActions";
import { RegisterBandModal } from "@/features/device-inventory/components/RegisterBandModal";
import s from "@/features/device-inventory/components/bands.module.css";
import { bandHealth } from "@/features/monitoring/bandStatus";
import { useDevices } from "@/features/monitoring/hooks/useMonitoring";
import type { Device } from "@/features/monitoring/types";
import { Panel } from "@/features/reports/components/Panel";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Face } from "@/shared/faces/Face";
import { Card } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";

/**
 * The hospital's stock of wearable bands — who has one, and who does not.
 *
 * Assigning a band is done from the patient's own page, where the pregnancy is
 * already on screen; this page is inventory, not the assignment flow. Its job
 * is the question inventory answers — how many bands exist, how many are on a
 * wrist right now, and which ones are broken or missing.
 */

const GROUPS: { key: StockGroup; label: string }[] = [
  { key: "assigned", label: "Assigned" },
  { key: "in_stock", label: "In stock" },
  { key: "attention", label: "Needs attention" },
];

/** The bands a picked bar or status row stands for, and what to call them. */
function picked(devices: Device[], pick: BandPick) {
  if (!pick) return null;
  if (pick.by === "status")
    return {
      label:
        statusSlices([]).find((x) => x.key === pick.key)?.label ?? pick.key,
      rows: devices.filter((d) => d.status === pick.key),
    };
  const bucket = bandBucket(pick.key);
  if (!bucket) return null;
  return {
    label: bucket.title,
    rows: devices.filter((d) => d.status === "assigned" && bucket.holds(d)),
  };
}

export default function DevicesPage() {
  usePageTitle("Devices");
  const [tab, setTab] = useState<StockGroup>("assigned");
  const [pick, setPick] = useState<BandPick>(null);
  const [showForm, setShowForm] = useState(false);

  const devices = useDevices();
  const rows = devices.data ?? [];
  const narrowed = picked(rows, pick);
  const shown = narrowed?.rows ?? rows.filter((d) => groupOf(d) === tab);
  const count = (group: StockGroup) =>
    rows.filter((d) => groupOf(d) === group).length;

  const choose = (next: BandPick) => {
    setPick(next);
    if (next?.by === "bucket") setTab("assigned");
    if (next?.by === "status")
      setTab(groupOf({ status: next.key as Device["status"] }));
  };

  if (devices.isPending)
    return (
      <Card>
        <Loader kind="band" label="Loading the bands" />
      </Card>
    );

  return (
    <>
      {showForm && <RegisterBandModal onClose={() => setShowForm(false)} />}

      {devices.isSuccess && rows.length > 0 && (
        <BandsOverview devices={rows} pick={pick} onPick={choose} />
      )}

      <Panel
        title="Band list"
        flush
        className={s.list}
        controls={
          <>
            <div
              className="mc-tabs"
              role="tablist"
              aria-label="Filter by status"
            >
              {GROUPS.map((g) => {
                const active = g.key === tab;
                return (
                  <button
                    key={g.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className="mc-tab"
                    onClick={() => {
                      setTab(g.key);
                      setPick(null);
                    }}
                  >
                    {g.label}
                    <span className="mc-tab-count">{count(g.key)}</span>
                  </button>
                );
              })}
            </div>
            {narrowed && (
              <button
                type="button"
                className={s.picked}
                aria-label={`Stop showing only: ${narrowed.label}`}
                onClick={() => setPick(null)}
              >
                {narrowed.label}
                <X strokeWidth={2} aria-hidden />
              </button>
            )}
            <button
              type="button"
              className="mc-btn"
              onClick={() => setShowForm(true)}
            >
              <Plus size={16} strokeWidth={2.2} aria-hidden />
              Register device
            </button>
          </>
        }
      >
        {devices.isError ? (
          <EmptyState
            title="Devices unavailable"
            text="This is not a statement that no device exists — the list could not be loaded. Refresh to try again."
          />
        ) : shown.length === 0 ? (
          <EmptyState
            icon={<Watch size={20} strokeWidth={1.9} aria-hidden />}
            title={
              narrowed
                ? "No band matches"
                : tab === "assigned"
                  ? "No band is currently assigned"
                  : tab === "in_stock"
                    ? "Nothing waiting in stock"
                    : "Nothing needs attention"
            }
            text={
              tab === "in_stock"
                ? "Register a device to add it to the hospital's stock."
                : "Devices move here as their status changes."
            }
          />
        ) : (
          <div className="mc-dtable-wrap">
            <table className={`mc-dtable ${s.table}`} aria-label="Bands">
              <thead>
                <tr>
                  <th>Band</th>
                  <th>{tab === "assigned" ? "Worn by" : "Supply"}</th>
                  <th>Status</th>
                  <th>Battery</th>
                  <th>Connection</th>
                  <th>Last data</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {shown.map((device) => (
                  <BandRow key={device.id} device={device} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}

const STATUS_BADGE: Partial<Record<Device["status"], string>> = {
  assigned: "mc-badge-info",
  in_stock: "mc-badge-stable",
};

function BandRow({ device }: { device: Device }) {
  const health = bandHealth(device);
  const connection = device.connection_status ?? "unknown";
  return (
    <tr>
      <td>
        <div className="mc-who">
          <BandPicture status={device.status} />
          <div className="mc-who-text">
            <span className={s.serial}>{device.serial_number}</span>
            {health.unverified && (
              <span className={s.warn}>
                <CircleAlert size={14} strokeWidth={1.9} aria-hidden />
                {health.unverified}
              </span>
            )}
            {device.notes && <span className={s.warn}>{device.notes}</span>}
          </div>
        </div>
      </td>
      <td>
        {device.is_assigned ? (
          <div className="mc-who">
            {device.wearer_patient_id && (
              <Face id={device.wearer_patient_id} size={38} />
            )}
            <div className="mc-who-text">
              <span className="mc-dtable-primary">{device.wearer_name}</span>
              {device.wearer_patient_id && (
                <Link
                  href={`/dashboard/patients/${device.wearer_patient_id}`}
                  className="mc-link"
                >
                  Open patient
                </Link>
              )}
            </div>
          </div>
        ) : (
          device.acquisition_display || "Not yet assigned"
        )}
      </td>
      <td>
        <span
          className={`mc-badge ${STATUS_BADGE[device.status] ?? "mc-badge-high"}`}
        >
          {device.status_display}
        </span>
      </td>
      <td>
        <Battery percent={device.battery_pct ?? null} />
      </td>
      <td>
        <span className={s.link} data-state={connection}>
          {connection === "connected" ? (
            <Wifi size={19} strokeWidth={1.9} aria-hidden />
          ) : (
            <WifiOff size={19} strokeWidth={1.9} aria-hidden />
          )}
          <span>
            {health.connection}
            <span className={s.sub}>{health.paired}</span>
          </span>
        </span>
      </td>
      <td>
        {health.lastData.text.replace(/^Last data (.)/, (_, first: string) =>
          first.toUpperCase()
        )}
        {health.firmware && <span className={s.sub}>{health.firmware}</span>}
      </td>
      <td>
        <DeviceActions device={device} />
      </td>
    </tr>
  );
}
