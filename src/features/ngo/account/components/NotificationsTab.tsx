"use client";

import { useState } from "react";
import { BellRing, Siren } from "lucide-react";

import { Card, Dot, Empty } from "../../components/blocks";
import { ErrorNote, InfoNote, btnPrimary } from "../../components/ui";
import { iconOf } from "../../notifications/look";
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
    <div className="ngo-split">
      <Card
        title="Notices in the portal"
        note="Turn a kind of notice off to stop it appearing in your list. This only affects you."
      >
        {prefs.mutable_types.length === 0 ? (
          <Empty icon={BellRing} title="Nothing can be turned off." />
        ) : (
          <ul className="ngo-prefs">
            {prefs.mutable_types.map((t) => (
              <li key={t.type}>
                <label>
                  <Dot icon={iconOf(t.type)} size={18} />
                  <span>{t.label}</span>
                  <input
                    type="checkbox"
                    className="ngo-switch"
                    checked={!muted.includes(t.type)}
                    onChange={() => toggle(t.type)}
                  />
                </label>
              </li>
            ))}
          </ul>
        )}
        <div className="ngo-stackgap ngo-gaptop">
          <ErrorNote error={save.error} />
          {saved && <InfoNote>Preferences saved.</InfoNote>}
          <div className="ngo-actions">
            <button
              type="button"
              disabled={save.isPending}
              className={btnPrimary}
              onClick={() =>
                save.mutate(muted, { onSuccess: () => setSaved(true) })
              }
            >
              {save.isPending ? "Saving…" : "Save preferences"}
            </button>
          </div>
        </div>
      </Card>
      <Card title="Always on">
        <Empty
          icon={Siren}
          tone="high"
          title="Emergency requests and updates"
          text="These always arrive, for everyone in the team, so no request waits unseen."
        />
      </Card>
    </div>
  );
}
