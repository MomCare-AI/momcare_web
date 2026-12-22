"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, Watch, X } from "lucide-react";

import { Panel, Side, Split } from "@/features/daily-work/parts";
import { ago } from "@/features/daily-work/when";
import { useDevices } from "@/features/monitoring/hooks/useMonitoring";
import { Face } from "@/shared/faces/Face";
import { AxisBars, ShareRows } from "@/shared/ui/charts";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";
import { LOW_BATTERY, batteryBars, deviceShare } from "../shares";
import { useDebouncedValue } from "../useDebouncedValue";
import { LookupHero } from "./LookupHero";
import s from "./lookup.module.css";

export function DeviceLookupTab({ areas }: { areas?: ReactNode }) {
  const devicesQuery = useDevices();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);

  const devices = useMemo(() => devicesQuery.data ?? [], [devicesQuery.data]);
  // A failed load is a dash, never 0 devices.
  const loaded = devicesQuery.isSuccess;
  const assigned = devices.filter((d) => d.is_assigned).length;

  const searching = debouncedSearch.trim().length > 0;
  const found = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return devices;
    return devices.filter((d) =>
      [d.serial_number, d.wearer_name, d.status_display]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [devices, debouncedSearch]);
  const rows = status ? found.filter((d) => d.status === status) : found;
  const reported = rows.filter((d) => d.battery_pct != null).length;

  return (
    <>
      <LookupHero
        areas={areas}
        title="Find a device"
        hint="Search by serial number or the patient wearing it."
        label="Search devices"
        placeholder="e.g. MC-2026-0413, Ayesha Bibi…"
        value={search}
        onChange={(value) => {
          setSearch(value);
          setStatus(null);
        }}
        numbers={[
          { label: "All devices", value: loaded ? devices.length : "—" },
          { label: "On a patient", value: loaded ? assigned : "—" },
          {
            label: "Not assigned",
            value: loaded ? devices.length - assigned : "—",
          },
        ]}
      />

      {devicesQuery.isError ? (
        <Panel>
          <EmptyState
            title={
              searching ? "Couldn't search devices" : "Couldn't load devices"
            }
            text="This is a problem reaching the server, not an empty result. Try again."
          />
        </Panel>
      ) : !loaded ? (
        <Panel title="Devices">
          <Loader kind="band" label="Loading the devices" />
        </Panel>
      ) : found.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<Search size={22} strokeWidth={1.9} aria-hidden />}
            title={searching ? "No devices match" : "No devices yet"}
            text={
              searching
                ? "Try a different serial number or wearer name."
                : "Bands appear here once they are added under Devices."
            }
          />
        </Panel>
      ) : (
        <Split wide="table">
          <Panel
            flush
            title={searching ? "Results" : "Every device"}
            count={found.length}
            aside={
              status ? (
                <button
                  type="button"
                  className="mc-picked"
                  onClick={() => setStatus(null)}
                >
                  Showing {rows.length} of {found.length}
                  <X size={16} strokeWidth={1.9} aria-hidden />
                  <span className="sr-only">Show every device</span>
                </button>
              ) : undefined
            }
          >
            <div className={`mc-dtable-wrap ${s.table}`}>
              <table className="mc-dtable">
                <thead>
                  <tr>
                    <th>Serial number</th>
                    <th>Status</th>
                    <th>Assigned to</th>
                    <th>Acquisition</th>
                    <th>Last seen</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <div className="mc-who">
                          <span
                            className="mc-dot"
                            data-tone={
                              d.status === "assigned"
                                ? "main"
                                : d.status === "in_stock"
                                  ? "lime"
                                  : "high"
                            }
                            aria-hidden
                          >
                            <Watch size={19} strokeWidth={1.9} />
                          </span>
                          <div className="mc-who-text">
                            <span className={s.name}>{d.serial_number}</span>
                            {d.battery_pct != null && (
                              <span className="mc-who-sub">
                                Battery {d.battery_pct}%
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`mc-badge ${
                            d.status === "assigned"
                              ? "mc-badge-stable"
                              : d.status === "in_stock"
                                ? "mc-badge-info"
                                : "mc-badge-critical"
                          }`}
                        >
                          {d.status_display}
                        </span>
                      </td>
                      <td>
                        {d.is_assigned ? (
                          d.wearer_patient_id ? (
                            <Link
                              href={`/dashboard/patients/${d.wearer_patient_id}`}
                              className={`mc-who ${s.name}`}
                              title="Open patient"
                            >
                              <Face id={d.wearer_patient_id} size={36} />
                              {d.wearer_name}
                              <ArrowUpRight
                                size={16}
                                strokeWidth={1.9}
                                aria-hidden
                              />
                            </Link>
                          ) : (
                            d.wearer_name
                          )
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>{d.acquisition_display || "—"}</td>
                      <td>{d.last_seen_at ? ago(d.last_seen_at) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          <Side>
            <Panel
              title="By status"
              note={searching ? "Of the devices found" : "Of every device"}
            >
              <ShareRows
                label="Devices by status"
                slices={deviceShare(found)}
                picked={status}
                onPick={(key) => setStatus(status === key ? null : key)}
              />
            </Panel>
            <Panel
              title="Battery"
              note={
                reported === 0
                  ? undefined
                  : `Last reported by ${reported} of ${rows.length}`
              }
            >
              {reported === 0 ? (
                <p className={s.none}>
                  None of these has reported its battery yet.
                </p>
              ) : (
                <AxisBars
                  label="Devices by battery charge"
                  yLabel="Devices"
                  height={150}
                  bars={batteryBars(rows)}
                  series={[
                    {
                      key: "low",
                      label: `${LOW_BATTERY}% or less`,
                      tone: "ink",
                    },
                    { key: "ok", label: "More", tone: "main" },
                  ]}
                />
              )}
            </Panel>
          </Side>
        </Split>
      )}
    </>
  );
}
