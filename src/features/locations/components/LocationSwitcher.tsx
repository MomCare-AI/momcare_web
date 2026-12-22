"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, MapPin, Search } from "lucide-react";

import { useLocations } from "../hooks/useLocations";
import { useLocationScope } from "../LocationScopeContext";
import { usePopMotion } from "@/shared/ui/popMotion";

interface Props {
  /** Icon-only, matching the sidebar's own collapsed nav items — no room
   *  for the search panel at that width, so collapsed just shows the pin. */
  collapsed: boolean;
  /** The hospital, named above the branch being looked at. */
  orgName?: string;
}

/**
 * Which single site the portal is scoped to, or every site at once —
 * the reference platform's own pattern (a dropdown right under the org
 * name, search + a bulleted list, "All locations" as its own top entry).
 * Portals its panel with `position: fixed` inside `.mc-portal` rather than
 * `position: absolute` — the sidebar itself scrolls (`overflow-y: auto`),
 * which would otherwise clip the panel the same way `.mc-dtable-wrap` did
 * for the table Action menus (see `shared/ui/ActionMenu.tsx`'s own note).
 */
export function LocationSwitcher({ collapsed, orgName }: Props) {
  const { selectedLocationId, setSelectedLocationId } = useLocationScope();
  const locationsQuery = useLocations();
  const locations = useMemo(
    () => locationsQuery.data?.results ?? [],
    [locationsQuery.data]
  );

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [pos, setPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const pop = usePopMotion("top left");
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const selected = locations.find((l) => l.id === selectedLocationId) ?? null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return locations;
    return locations.filter((l) => l.name.toLowerCase().includes(q));
  }, [locations, search]);

  useEffect(() => {
    if (!open) return;

    const place = () => {
      const r = btnRef.current?.getBoundingClientRect();
      if (!r) return;
      setPos({ top: r.bottom + 6, left: r.left, width: r.width });
    };
    place();

    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        btnRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (id: string | null) => {
    setSelectedLocationId(id);
    setOpen(false);
    setSearch("");
  };

  return (
    <div className="mc-locationswitch-wrap">
      <button
        ref={btnRef}
        type="button"
        className="mc-locationswitch"
        aria-haspopup="listbox"
        aria-expanded={open}
        title={
          collapsed ? (selected ? selected.name : "All locations") : orgName
        }
        onClick={() => setOpen((v) => !v)}
      >
        <MapPin size={18} strokeWidth={1.9} aria-hidden />
        <span className="mc-locationswitch-text mc-sidebar-fade">
          {orgName && <span className="mc-locationswitch-org">{orgName}</span>}
          <span className="mc-locationswitch-label">
            {selected ? selected.name : "All Locations"}
          </span>
        </span>
        <ChevronDown
          className="mc-sidebar-fade"
          size={14}
          strokeWidth={2}
          aria-hidden
          style={{
            marginLeft: "auto",
            flex: "none",
            transform: open ? "rotate(180deg)" : undefined,
            transition: "transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        />
      </button>

      {pos &&
        typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                key="panel"
                {...pop.panel}
                ref={panelRef}
                role="listbox"
                aria-label="Choose a location"
                className="mc-locationswitch-panel"
                style={{
                  ...pop.panel.style,
                  position: "fixed",
                  top: pos.top,
                  left: pos.left,
                  width: Math.max(pos.width, 240),
                  zIndex: 200,
                }}
              >
                <div className="mc-locationswitch-search">
                  <Search size={13} strokeWidth={2} aria-hidden />
                  <input
                    maxLength={100}
                    autoFocus
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search location…"
                    aria-label="Search locations"
                  />
                </div>

                <ul className="mc-locationswitch-list">
                  <motion.li
                    role="option"
                    aria-selected={selectedLocationId === null}
                    {...pop.item(0)}
                  >
                    <button
                      type="button"
                      className="mc-locationswitch-option"
                      onClick={() => choose(null)}
                    >
                      <span
                        className="mc-locationswitch-dot"
                        data-active={selectedLocationId === null}
                        aria-hidden
                      />
                      All Locations
                      {selectedLocationId === null && (
                        <Check
                          size={13}
                          strokeWidth={2.4}
                          aria-hidden
                          style={{ marginLeft: "auto" }}
                        />
                      )}
                    </button>
                  </motion.li>

                  {locationsQuery.isPending && (
                    <li className="mc-locationswitch-empty">Loading…</li>
                  )}
                  {locationsQuery.isSuccess && filtered.length === 0 && (
                    <li className="mc-locationswitch-empty">
                      No locations match
                    </li>
                  )}
                  {filtered.map((loc, i) => (
                    <motion.li
                      key={loc.id}
                      role="option"
                      aria-selected={selectedLocationId === loc.id}
                      {...pop.item(i + 1)}
                    >
                      <button
                        type="button"
                        className="mc-locationswitch-option"
                        onClick={() => choose(loc.id)}
                      >
                        <span
                          className="mc-locationswitch-dot"
                          data-active={selectedLocationId === loc.id}
                          aria-hidden
                        />
                        {loc.name}
                        {selectedLocationId === loc.id && (
                          <Check
                            size={13}
                            strokeWidth={2.4}
                            aria-hidden
                            style={{ marginLeft: "auto" }}
                          />
                        )}
                      </button>
                    </motion.li>
                  ))}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>,
          document.querySelector(".mc-portal") ?? document.body
        )}
    </div>
  );
}
