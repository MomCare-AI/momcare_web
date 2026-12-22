"use client";

import { useState } from "react";
import { MapPin, MapPinPlus } from "lucide-react";

import {
  AdminAreaPicker,
  type AreaChoice,
} from "@/features/geo/components/AdminAreaPicker";
import { Card, Dot, Empty } from "../../components/blocks";
import { ListSkeleton } from "../../components/NgoSkeletons";
import {
  ErrorNote,
  Pill,
  btnPrimary,
  btnSmallDanger,
} from "../../components/ui";
import {
  useAddServiceArea,
  useRemoveServiceArea,
  useServiceAreas,
} from "../hooks";

/**
 * Where the NGO works. Emergency requests and band applications reach it only
 * for these areas. Removing an area keeps it as a record, marked inactive.
 */
export function ServiceAreasTab({
  canManage,
  country,
}: {
  canManage: boolean;
  country: string;
}) {
  const areas = useServiceAreas();
  const add = useAddServiceArea();
  const remove = useRemoveServiceArea();
  const [choice, setChoice] = useState<AreaChoice>({
    admin1: null,
    admin2: null,
  });
  const live = areas.data?.filter((a) => a.is_active).length ?? 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (choice.admin1 === null) return;
    add.mutate(
      { country_code: country, admin1: choice.admin1, admin2: choice.admin2 },
      { onSuccess: () => setChoice({ admin1: null, admin2: null }) }
    );
  };

  return (
    <div className="ngo-split">
      <Card
        title="Where you work"
        count={areas.data ? live : undefined}
        note="Emergency requests and band applications reach you only from these areas."
      >
        <ErrorNote error={areas.error ?? remove.error} />
        {areas.isLoading && <ListSkeleton rows={3} />}
        {areas.data?.length === 0 && (
          <Empty
            icon={MapPin}
            title="No service areas yet."
            text="Until one is added, no request or application can reach you."
          />
        )}
        <ul className="ngo-list">
          {areas.data?.map((a) => (
            <li key={a.id} className="ngo-item">
              <Dot
                icon={MapPin}
                tone={a.is_active ? "main" : undefined}
                size={18}
              />
              <span className="ngo-item-main">
                <span className="ngo-item-title">{a.label}</span>
              </span>
              {a.is_active ? (
                <Pill tone="green">Active</Pill>
              ) : (
                <Pill tone="slate">Removed</Pill>
              )}
              {canManage && a.is_active && (
                <button
                  type="button"
                  className={btnSmallDanger}
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(a.id)}
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      </Card>

      {canManage && (
        <Card
          title={
            <>
              <Dot icon={MapPinPlus} tone="lime" size={18} />
              Add a service area
            </>
          }
        >
          <form onSubmit={submit} className="ngo-stackgap">
            <AdminAreaPicker
              country={country}
              value={choice}
              onChange={setChoice}
              idPrefix="service-area"
            />
            <p className="ngo-hint">
              Choose “Whole province” to cover all of it.
            </p>
            <ErrorNote error={add.error} />
            <div className="ngo-actions">
              <button
                type="submit"
                disabled={choice.admin1 === null || add.isPending}
                className={btnPrimary}
              >
                {add.isPending ? "Adding…" : "Add area"}
              </button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
