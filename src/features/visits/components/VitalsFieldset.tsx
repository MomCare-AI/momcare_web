"use client";

import { GLUCOSE_CONTEXTS, type VitalsFields } from "../words";
import { SelectField } from "@/shared/ui/SelectField";

/** The vitals boxes of a visit form: the same for an antenatal and a postnatal visit. */
export function VitalsFieldset<F extends VitalsFields>({
  f,
  set,
}: {
  f: F;
  set: <K extends keyof VitalsFields>(k: K, v: VitalsFields[K]) => void;
}) {
  const num = (
    id: string,
    label: string,
    key: Exclude<keyof VitalsFields, "glucoseContext">,
    unit: string
  ) => (
    <div>
      <label className="mc-label" htmlFor={id}>
        {label} <span className="mc-unit">({unit})</span>
      </label>
      <input
        maxLength={8}
        id={id}
        className="mc-input"
        inputMode="decimal"
        value={f[key]}
        onChange={(e) => set(key, e.target.value)}
      />
    </div>
  );

  return (
    <fieldset
      style={{ border: 0, padding: 0, margin: "22px 0 0", minWidth: 0 }}
    >
      <legend
        className="mc-card-title"
        style={{ padding: 0, marginBottom: 10 }}
      >
        Vitals
      </legend>
      <div className="mc-formgrid">
        {num("v-sys", "Blood pressure, top", "systolic", "mmHg")}
        {num("v-dia", "Blood pressure, bottom", "diastolic", "mmHg")}
        {num("v-hr", "Heart rate", "heartRate", "per min")}
        {num("v-temp", "Temperature", "temperature", "°F")}
        {num("v-spo2", "Oxygen level", "spo2", "%")}
        {num("v-rr", "Breathing rate", "respiratoryRate", "per min")}
        {num("v-hb", "Haemoglobin", "hemoglobin", "g/dL")}
        {num("v-glu", "Blood sugar", "glucose", "mg/dL")}
        <div>
          <label className="mc-label" htmlFor="v-glu-ctx">
            Blood sugar taken
          </label>
          <SelectField
            id="v-glu-ctx"
            className="mc-input"
            value={f.glucoseContext}
            onChange={(e) => set("glucoseContext", e.target.value)}
          >
            {GLUCOSE_CONTEXTS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </SelectField>
        </div>
      </div>
    </fieldset>
  );
}
