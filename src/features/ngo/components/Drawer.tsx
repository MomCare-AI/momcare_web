"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

/** A right-hand detail panel. Escape or a click outside closes it. */
export function Drawer({
  label,
  title,
  lead,
  badges,
  onClose,
  children,
}: {
  /** Accessible name of the dialog. */
  label: string;
  title: ReactNode;
  /** A face or an icon before the title. */
  lead?: ReactNode;
  badges?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="ngo-drawer-wrap">
      <div className="mc-ngo-backdrop" onClick={onClose} aria-hidden />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="ngo-drawer mc-ngo-drawer-panel"
      >
        <div className="ngo-drawer-head">
          {lead}
          <div className="ngo-item-main">
            <h2>{title}</h2>
            {badges && <div className="ngo-badges">{badges}</div>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="mc-iconbtn"
          >
            <X size={18} strokeWidth={1.9} aria-hidden />
          </button>
        </div>
        <div className="ngo-drawer-body">{children}</div>
      </aside>
    </div>
  );
}

/** One part of a drawer, under its own heading. */
export function DrawerPart({
  title,
  aside,
  children,
}: {
  title?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section>
      {title && (
        <div className="ngo-part-head">
          <h3 className="ngo-h3">{title}</h3>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}
