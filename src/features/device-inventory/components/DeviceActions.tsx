"use client";

import { useState } from "react";

import type { Device } from "@/features/monitoring/types";

import { DeviceStatusModal } from "./DeviceStatusModal";
import { CoverageModal } from "./CoverageModal";
import { statusChoices } from "../words";
import s from "./bands.module.css";

/** The two things a hospital does with a band from the stock list: change what it is now, and see its days with data. */
export function DeviceActions({ device }: { device: Device }) {
  const [open, setOpen] = useState<"status" | "coverage" | null>(null);
  const canChange = statusChoices(device).length > 0;
  return (
    <div className={s.actions}>
      {canChange && (
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          onClick={() => setOpen("status")}
        >
          Change status
        </button>
      )}
      <button
        type="button"
        className="mc-btn-ghost mc-btn-sm"
        onClick={() => setOpen("coverage")}
      >
        Days with data
      </button>
      {open === "status" && (
        <DeviceStatusModal device={device} onClose={() => setOpen(null)} />
      )}
      {open === "coverage" && (
        <CoverageModal device={device} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
