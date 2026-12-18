"use client";
import { SelectField } from "@/shared/ui/SelectField";

/** Every IANA zone the browser knows, UTC first (the list leaves UTC itself out). Empty on a
 *  browser without the API: the field falls back to typing the name. */
const ZONES: string[] = (() => {
  try {
    const zones = Intl.supportedValuesOf("timeZone");
    return zones.includes("UTC") ? zones : ["UTC", ...zones];
  } catch {
    return [];
  }
})();

/** "Time there now: 9:00 PM", so a wrong zone shows at once (a Pakistan hospital on UTC ran
 *  five hours early, seen 10 Dec 2026). */
export function clockIn(zone: string): string {
  try {
    const now = new Date().toLocaleTimeString("en-US", {
      timeZone: zone,
      hour: "numeric",
      minute: "2-digit",
    });
    return `Time there now: ${now}. Report times, "today" and appointments follow this.`;
  } catch {
    return "Not a time zone name this browser knows.";
  }
}

/** A time zone picker: the real zone names, never free text nobody fills (hospitals and
 *  branches sat on UTC, and a blank branch zone was refused by the server). A stored zone
 *  the list does not have is kept as the first option rather than lost. */
export function TimeZoneSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (zone: string) => void;
}) {
  const zone = value || "UTC";
  return (
    <>
      {ZONES.length > 0 ? (
        <SelectField
          id={id}
          className="mc-input"
          value={zone}
          onChange={(e) => onChange(e.target.value)}
        >
          {(ZONES.includes(zone) ? ZONES : [zone, ...ZONES]).map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </SelectField>
      ) : (
        <input
          maxLength={64}
          id={id}
          className="mc-input"
          value={value}
          placeholder="e.g. Asia/Karachi"
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      <p className="mc-hint">{clockIn(zone)}</p>
    </>
  );
}
