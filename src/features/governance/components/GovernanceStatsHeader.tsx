"use client";

import { useState } from "react";
import {
  BadgeCheck,
  Building2,
  MapPin,
  Pencil,
  Stethoscope,
  Users,
} from "lucide-react";

import { usePortal } from "@/app/(portal)/dashboard/portal";
import { Tile, Tiles } from "@/features/reports/components/Panel";
import { EditOrganizationModal } from "./EditOrganizationModal";
import s from "./manage.module.css";

function formatEstablished(value: string | null): string | null {
  if (!value) return null;
  const year = new Date(value).getFullYear();
  return Number.isFinite(year) ? `Est. ${year}` : null;
}

/** The hospital itself, above the tabs: its name and state, then how much it holds. */
export function GovernanceStatsHeader() {
  const { org, isHospitalAdmin } = usePortal();
  const established = formatEstablished(org.established_date);
  const [editOpen, setEditOpen] = useState(false);
  const icon = { size: 21, strokeWidth: 1.9 } as const;

  return (
    <div className={s.header}>
      <section className={s.hospital} aria-label="Hospital">
        <span className="mc-dot" data-tone="lime" aria-hidden>
          <Building2 size={23} strokeWidth={1.9} />
        </span>
        <div>
          <h2>{org.name}</h2>
          <p>
            {isHospitalAdmin && (
              <span>
                <BadgeCheck size={16} strokeWidth={1.9} aria-hidden />
                {org.status_display}
              </span>
            )}
            {established && <span>{established}</span>}
          </p>
        </div>
        {isHospitalAdmin && (
          <>
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              onClick={() => setEditOpen(true)}
            >
              <Pencil size={15} strokeWidth={1.9} aria-hidden />
              Edit organization
            </button>
            <EditOrganizationModal
              open={editOpen}
              onClose={() => setEditOpen(false)}
            />
          </>
        )}
      </section>
      <Tiles>
        <Tile
          icon={<MapPin {...icon} />}
          tone="soft"
          label="Locations"
          value={org.location_count}
        />
        <Tile
          icon={<Stethoscope {...icon} />}
          tone="soft"
          label="Staff"
          value={org.staff_count}
        />
        <Tile
          icon={<Users {...icon} />}
          tone="soft"
          label="Patients"
          value={org.patient_count}
        />
      </Tiles>
    </div>
  );
}
