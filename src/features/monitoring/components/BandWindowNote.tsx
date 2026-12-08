import { windowQualityText, windowSpan } from "../bandStatus";
import type { VitalReading } from "../types";

/**
 * What a band reading adds to its row: the five-minute window it covers, how
 * complete the data in it was, SpO2 and breathing rate (which feed the safety
 * net only), and steps. Absent values stay visibly absent; an insufficient
 * window shows no values, never a normal-looking one. Renders nothing for a
 * manual reading.
 */
export function BandWindowNote({ reading }: { reading: VitalReading }) {
  if (reading.source !== "device") return null;
  const span = windowSpan(reading.window_start, reading.window_end);
  const quality = windowQualityText(reading.window_quality);
  const extras = [
    reading.spo2 ? `SpO2 ${Number(reading.spo2)}%` : null,
    reading.respiratory_rate
      ? `Breathing ${Number(reading.respiratory_rate)}/min`
      : null,
    typeof reading.steps === "number"
      ? `Steps ${reading.steps} (not used for risk)`
      : null,
  ].filter(Boolean);
  if (!span && !quality && extras.length === 0 && !reading.unverified_device) {
    return null;
  }
  return (
    <div className="mc-dtable-sub" data-testid="band-window-note">
      {span && <div>Window {span}</div>}
      {quality && <div>{quality}</div>}
      {extras.length > 0 && <div>{extras.join(" · ")}</div>}
      {reading.unverified_device && (
        <div>Unverified band: not clinically validated</div>
      )}
    </div>
  );
}
