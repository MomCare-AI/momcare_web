"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";

import { usePortal } from "@/app/(portal)/dashboard/portal";
import { useStaffList } from "@/features/staff/hooks/useStaff";
import { Panel } from "@/features/reports/components/Panel";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { LocationsTable } from "@/features/locations/components/LocationsTable";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";
import { CreateLocationModal } from "./CreateLocationModal";

const MANAGER_ROLE_CODES = new Set([
  "hospital_admin",
  "provider",
  "nurse",
  "care_manager",
]);

export function LocationsTab() {
  const { isHospitalAdmin } = usePortal();
  const locationsQuery = useLocations();
  const staffQuery = useStaffList();

  const [showForm, setShowForm] = useState(false);

  const locations = locationsQuery.data?.results ?? [];
  const managers = (staffQuery.data ?? []).filter((m) =>
    MANAGER_ROLE_CODES.has(m.role_code)
  );

  return (
    <>
      {locationsQuery.isPending && <Loader label="Loading the locations" />}

      {locationsQuery.isError && (
        <Panel title="Locations">
          <EmptyState
            icon={<MapPin size={20} strokeWidth={1.9} aria-hidden />}
            title="Couldn't load locations"
            text="This is a problem reaching the server, not an empty hospital. Refresh to try again."
          />
        </Panel>
      )}

      {locationsQuery.isSuccess && (
        <LocationsTable
          locations={locations}
          staff={staffQuery.data}
          canAddLocation={isHospitalAdmin}
          onAddLocation={() => setShowForm(true)}
        />
      )}

      {isHospitalAdmin && (
        <CreateLocationModal
          open={showForm}
          onClose={() => setShowForm(false)}
          managers={managers}
        />
      )}
    </>
  );
}
