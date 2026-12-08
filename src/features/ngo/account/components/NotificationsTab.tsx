"use client";

import { useState } from "react";

import { ErrorNote, InfoNote, Panel, btnPrimary } from "../../components/ui";
import { useSavePreferences } from "../hooks";
import type { NgoNotificationPrefs } from "../types";

/**
 * Which kinds of notice this person can silence in the portal. Emergency
 * requests are not on the list: they always arrive, on purpose.
 */
export function NotificationsTab({ prefs }: { prefs: NgoNotificationPrefs }) {
  const save = useSavePreferences();
  const [muted, setMuted] = useState<string[]>(prefs.muted_in_app_types);
  const [saved, setSaved] = useState(false);

  const toggle = (type: string) => {
    setSaved(false);
    setMuted((m) =>
      m.includes(type) ? m.filter((t) => t !== type) : [...m, type]
    );
  };

  return (
    <div className="mt-6 max-w-xl">
      <Panel title="Notices in the portal">
        <p className="mb-4 text-sm text-slate-600">
          Untick a kind of notice to stop it appearing in your list. This only
          affects you. Emergency requests and updates always arrive.
        </p>
        <div className="space-y-2">
          {prefs.mutable_types.map((t) => (
            <label
              key={t.type}
              className="flex items-center gap-3 text-sm text-slate-800"
            >
              <input
                type="checkbox"
                checked={!muted.includes(t.type)}
                onChange={() => toggle(t.type)}
                className="h-4 w-4 accent-teal-600"
              />
              {t.label}
            </label>
          ))}
          {prefs.mutable_types.length === 0 && (
            <p className="text-sm text-slate-500">Nothing can be turned off.</p>
          )}
        </div>
        <ErrorNote error={save.error} />
        {saved && <InfoNote>Preferences saved.</InfoNote>}
        <button
          type="button"
          disabled={save.isPending}
          className={`${btnPrimary} mt-4`}
          onClick={() =>
            save.mutate(muted, { onSuccess: () => setSaved(true) })
          }
        >
          {save.isPending ? "Saving…" : "Save preferences"}
        </button>
      </Panel>
    </div>
  );
}
