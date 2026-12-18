"use client";

import { useForm } from "react-hook-form";
import { filtered, keepPlace } from "@/shared/lib/validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { orgStep3Schema, type OrgStep3Data } from "./hwSchemas";
import { isSupported, regionLabelFor } from "../regions";
import { SelectField } from "@/shared/ui/SelectField";

const COUNTRIES = [
  "Afghanistan",
  "Albania",
  "Algeria",
  "Argentina",
  "Armenia",
  "Australia",
  "Austria",
  "Azerbaijan",
  "Bahrain",
  "Bangladesh",
  "Belarus",
  "Belgium",
  "Bolivia",
  "Bosnia and Herzegovina",
  "Brazil",
  "Bulgaria",
  "Cambodia",
  "Cameroon",
  "Canada",
  "Chile",
  "China",
  "Colombia",
  "Congo (DRC)",
  "Costa Rica",
  "Croatia",
  "Cuba",
  "Cyprus",
  "Czech Republic",
  "Denmark",
  "Dominican Republic",
  "Ecuador",
  "Egypt",
  "El Salvador",
  "Estonia",
  "Ethiopia",
  "Finland",
  "France",
  "Georgia",
  "Germany",
  "Ghana",
  "Greece",
  "Guatemala",
  "Honduras",
  "Hungary",
  "India",
  "Indonesia",
  "Iran",
  "Iraq",
  "Ireland",
  "Israel",
  "Italy",
  "Jamaica",
  "Japan",
  "Jordan",
  "Kazakhstan",
  "Kenya",
  "Kuwait",
  "Kyrgyzstan",
  "Latvia",
  "Lebanon",
  "Libya",
  "Lithuania",
  "Luxembourg",
  "Malaysia",
  "Mali",
  "Mexico",
  "Moldova",
  "Morocco",
  "Mozambique",
  "Myanmar",
  "Nepal",
  "Netherlands",
  "New Zealand",
  "Nicaragua",
  "Nigeria",
  "Norway",
  "Oman",
  "Pakistan",
  "Palestine",
  "Panama",
  "Paraguay",
  "Peru",
  "Philippines",
  "Poland",
  "Portugal",
  "Qatar",
  "Romania",
  "Russia",
  "Saudi Arabia",
  "Senegal",
  "Serbia",
  "Singapore",
  "Slovakia",
  "Slovenia",
  "Somalia",
  "South Africa",
  "South Korea",
  "Spain",
  "Sri Lanka",
  "Sudan",
  "Sweden",
  "Switzerland",
  "Syria",
  "Taiwan",
  "Tajikistan",
  "Tanzania",
  "Thailand",
  "Tunisia",
  "Turkey",
  "Turkmenistan",
  "Uganda",
  "Ukraine",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
  "Uruguay",
  "Uzbekistan",
  "Venezuela",
  "Vietnam",
  "Yemen",
  "Zambia",
  "Zimbabwe",
];

interface Props {
  defaultValues?: Partial<OrgStep3Data>;
  onSubmit: (data: OrgStep3Data) => void;
  onBack: () => void;
}

export default function HwOrgStep3Location({
  defaultValues,
  onSubmit,
  onBack,
}: Props) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<OrgStep3Data>({
    resolver: zodResolver(orgStep3Schema),
    // Flag a mistake as soon as the user leaves the field, then keep
    // re-checking as they correct it.
    mode: "onTouched",
    defaultValues,
  });

  // Shown, never submitted. The server derives the region from the country on
  // save; this only lets someone see the consequence of the choice they are
  // making instead of discovering it afterwards.
  const country = watch("country");
  const regionLabel = regionLabelFor(country);
  const regionKnown = isSupported(country);

  return (
    <div>
      <div className="hw-step-head">
        <span className="hw-eyebrow">Step 4 — Location &amp; Credentials</span>
        <h1 className="hw-title">Address &amp; registration details</h1>
        <p className="hw-desc">
          Used by our review team to cross-check your organization against
          public records. City is used for the reviewer&apos;s public lookup
          check.
        </p>
      </div>

      <form id="hw-step-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="hw-field">
          <label className="hw-label" htmlFor="hw-addressLine1">
            Address line 1 <span className="hw-req">*</span>
          </label>
          <input
            maxLength={200}
            id="hw-addressLine1"
            {...register("addressLine1")}
            type="text"
            placeholder="Street address, P.O. box, company name"
            className={`hw-input${errors.addressLine1 ? " hw-input-err" : ""}`}
          />
          {errors.addressLine1 && (
            <span className="hw-err-msg">{errors.addressLine1.message}</span>
          )}
        </div>

        <div className="hw-field hw-mt">
          <label className="hw-label" htmlFor="hw-addressLine2">
            Address line 2 <span className="hw-opt-tag">optional</span>
          </label>
          <input
            maxLength={200}
            id="hw-addressLine2"
            {...register("addressLine2")}
            type="text"
            placeholder="Apartment, suite, unit, building, floor"
            className="hw-input"
          />
        </div>

        <div className="hw-grid-2 hw-mt">
          <div className="hw-field">
            <label className="hw-label" htmlFor="hw-city">
              City <span className="hw-req">*</span>
            </label>
            <input
              maxLength={80}
              id="hw-city"
              {...filtered(register("city"), keepPlace)}
              type="text"
              placeholder="e.g. London"
              className={`hw-input${errors.city ? " hw-input-err" : ""}`}
            />
            <span className="hw-hint">
              Used for reviewer&apos;s public lookup check.
            </span>
            {errors.city && (
              <span className="hw-err-msg">{errors.city.message}</span>
            )}
          </div>
          <div className="hw-field">
            <label className="hw-label" htmlFor="hw-stateProvince">
              State / Province <span className="hw-req">*</span>
            </label>
            <input
              maxLength={80}
              id="hw-stateProvince"
              {...filtered(register("stateProvince"), keepPlace)}
              type="text"
              placeholder="e.g. England"
              className={`hw-input${errors.stateProvince ? " hw-input-err" : ""}`}
            />
            {errors.stateProvince && (
              <span className="hw-err-msg">{errors.stateProvince.message}</span>
            )}
          </div>
        </div>

        <div className="hw-grid-2 hw-mt">
          <div className="hw-field">
            <label className="hw-label" htmlFor="hw-postalCode">
              Postal code <span className="hw-req">*</span>
            </label>
            <input
              maxLength={20}
              id="hw-postalCode"
              {...register("postalCode")}
              type="text"
              placeholder="e.g. SW1A 1AA"
              className={`hw-input${errors.postalCode ? " hw-input-err" : ""}`}
            />
            {errors.postalCode && (
              <span className="hw-err-msg">{errors.postalCode.message}</span>
            )}
          </div>
          <div className="hw-field">
            <label className="hw-label" htmlFor="hw-country">
              Country <span className="hw-req">*</span>
            </label>
            <SelectField
              id="hw-country"
              {...filtered(register("country"), keepPlace)}
              defaultValue=""
              className={`hw-input hw-select${errors.country ? " hw-input-err" : ""}`}
            >
              <option value="" disabled>
                Select country
              </option>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </SelectField>
            {errors.country && (
              <span className="hw-err-msg">{errors.country.message}</span>
            )}
          </div>

          {country && (
            <div className="hw-field">
              <label className="hw-label" htmlFor="risk-region">
                Risk model region
              </label>
              <input
                id="risk-region"
                className="hw-input"
                value={regionLabel}
                readOnly
                disabled
                tabIndex={-1}
                aria-describedby="risk-region-hint"
              />
              <span className="hw-hint" id="risk-region-hint">
                {regionKnown
                  ? "Set automatically from the country. Risk predictions use data for this population."
                  : "No model has been trained for this population, so risk is assessed by clinical rules instead."}
              </span>
            </div>
          )}
        </div>

        <div className="hw-field hw-mt-lg">
          <label className="hw-label" htmlFor="hw-licenseNo">
            Self-declared license / registration no.{" "}
            <span className="hw-req">*</span>
          </label>
          <input
            maxLength={100}
            id="hw-licenseNo"
            {...register("licenseNo")}
            type="text"
            placeholder="e.g. PHC-2026-LHR-441"
            className={`hw-input${errors.licenseNo ? " hw-input-err" : ""}`}
          />
          <div className="hw-info-badge">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle
                cx="7"
                cy="7"
                r="6"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <path
                d="M7 6.5V10M7 4.5v.5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
            Not verified against a live registry — strengthens the
            reviewer&apos;s judgment call.
          </div>
          {errors.licenseNo && (
            <span className="hw-err-msg">{errors.licenseNo.message}</span>
          )}
        </div>
      </form>
    </div>
  );
}
