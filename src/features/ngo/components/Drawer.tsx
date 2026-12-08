"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

/** A right-hand detail panel. Escape or a click outside closes it. */
export function Drawer({
  label,
  title,
  badges,
  onClose,
  children,
}: {
  /** Accessible name of the dialog. */
  label: string;
  title: string;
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
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-slate-900/40"
        onClick={onClose}
        aria-hidden
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="relative flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white shadow-xl"
      >
        <div className="flex items-start justify-between p-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            {badges && (
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {badges}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        {children}
      </aside>
    </div>
  );
}
