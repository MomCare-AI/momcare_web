"use client";

import { useForm } from "react-hook-form";
import { filtered, keepPhone } from "@/shared/lib/validation";
import { zodResolver } from "@hookform/resolvers/zod";

import { useDistricts, useProvinces } from "@/features/geo/hooks";
import { orgInfoSchema, type OrgInfoData } from "../schemas";
import { SelectField } from "@/shared/ui/SelectField";

/** The wizard is for Pakistani organizations (CNIC, SECP); the server reads PK too. */
const COUNTRY = "PK";

interface Props {
  defaultValues?: Partial<OrgInfoData>;
  onSubmit: (data: OrgInfoData) => void;
}

export default function NgoStep1Organization({
  defaultValues,
  onSubmit,
}: Props) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<OrgInfoData>({
    resolver: zodResolver(orgInfoSchema),
    // Flag a mistake as soon as the user leaves the field, then keep
    // re-checking as they correct it.
    mode: "onTouched",
    defaultValues: { serviceAreas: [], website: "", ...defaultValues },
  });

  const province = watch("admin1") as number | undefined;
  const district = watch("admin2") as number | undefined;
  const areas = watch("serviceAreas") ?? [];
  const provinces = useProvinces(COUNTRY);
  const districts = useDistricts(COUNTRY, province ?? null);

  const toggleArea = (id: number, label: string) =>
    setValue(
      "serviceAreas",
      areas.some((a) => a.admin1 === id)
        ? areas.filter((a) => a.admin1 !== id)
        : [...areas, { admin1: id, label }],
      { shouldValidate: true }
    );

  return (
    <div>
      <div className="hw-step-head">
        <span className="hw-eyebrow">Step 1 — Organization Information</span>
        <h1 className="hw-title">Tell us about your organization</h1>
        <p className="hw-desc">
          Basic details about your NGO and where it works. A MomCare reviewer
          checks these against your registration documents before any account is
          created.
        </p>
      </div>

      <form id="hw-step-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="hw-field">
          <label className="hw-label" htmlFor="orgName">
            Organization name <span className="hw-req">*</span>
          </label>
          <input
            maxLength={150}
            {...register("orgName")}
            id="orgName"
            type="text"
            autoComplete="organization"
            placeholder="e.g. Helping Hands Foundation"
            className={`hw-input hw-input-lg${errors.orgName ? " hw-input-err" : ""}`}
          />
          {errors.orgName && (
            <span className="hw-err-msg">{errors.orgName.message}</span>
          )}
        </div>

        <div className="hw-grid-2 hw-mt-lg">
          <div className="hw-field">
            <label className="hw-label" htmlFor="orgEmail">
              Official email <span className="hw-req">*</span>
            </label>
            <input
              {...register("orgEmail")}
              id="orgEmail"
              type="email"
              autoComplete="email"
              placeholder="info@yourngo.org"
              className={`hw-input${errors.orgEmail ? " hw-input-err" : ""}`}
            />
            {errors.orgEmail && (
              <span className="hw-err-msg">{errors.orgEmail.message}</span>
            )}
          </div>
          <div className="hw-field">
            <label className="hw-label" htmlFor="orgPhone">
              Official phone <span className="hw-req">*</span>
            </label>
            <input
              {...filtered(register("orgPhone"), keepPhone)}
              id="orgPhone"
              type="tel"
              autoComplete="tel"
              placeholder="+92 300 1234567"
              className={`hw-input${errors.orgPhone ? " hw-input-err" : ""}`}
            />
            {errors.orgPhone && (
              <span className="hw-err-msg">{errors.orgPhone.message}</span>
            )}
          </div>
        </div>

        <div className="hw-field hw-mt-lg">
          <label className="hw-label" htmlFor="website">
            Website <span className="hw-opt-tag">optional</span>
          </label>
          <input
            {...register("website")}
            id="website"
            type="url"
            placeholder="https://yourngo.org"
            className={`hw-input${errors.website ? " hw-input-err" : ""}`}
          />
          {errors.website && (
            <span className="hw-err-msg">{errors.website.message}</span>
          )}
        </div>

        <div className="hw-grid-2 hw-mt-lg">
          <div className="hw-field">
            <label className="hw-label" htmlFor="province">
              Province / administrative area <span className="hw-req">*</span>
            </label>
            <SelectField
              id="province"
              value={province ?? ""}
              disabled={provinces.isLoading}
              onChange={(e) => {
                const id = Number(e.target.value);
                setValue("admin1", id, { shouldValidate: true });
                setValue(
                  "admin1Name",
                  provinces.data?.find((a) => a.id === id)?.name ?? ""
                );
                // A district belongs to one province.
                setValue("admin2", undefined as unknown as number);
                setValue("admin2Name", "");
              }}
              className={`hw-input hw-select${errors.admin1 ? " hw-input-err" : ""}`}
            >
              <option value="" disabled>
                {provinces.isLoading ? "Loading…" : "Select province"}
              </option>
              {provinces.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </SelectField>
            {errors.admin1 && (
              <span className="hw-err-msg">{errors.admin1.message}</span>
            )}
            {provinces.isError && (
              <span className="hw-err-msg" role="alert">
                The provinces could not be loaded. Reload the page to try again.
              </span>
            )}
          </div>
          <div className="hw-field">
            <label className="hw-label" htmlFor="district">
              District <span className="hw-req">*</span>
            </label>
            <SelectField
              id="district"
              value={district ?? ""}
              disabled={!province || districts.isLoading}
              onChange={(e) => {
                const id = Number(e.target.value);
                setValue("admin2", id, { shouldValidate: true });
                setValue(
                  "admin2Name",
                  districts.data?.find((a) => a.id === id)?.name ?? ""
                );
              }}
              className={`hw-input hw-select${errors.admin2 ? " hw-input-err" : ""}`}
            >
              <option value="" disabled>
                {province ? "Select district" : "Choose a province first"}
              </option>
              {districts.data?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </SelectField>
            {errors.admin2 && (
              <span className="hw-err-msg">{errors.admin2.message}</span>
            )}
          </div>
        </div>

        <div className="hw-field hw-mt-lg">
          <label className="hw-label" htmlFor="address">
            Official address <span className="hw-req">*</span>
          </label>
          <textarea
            maxLength={200}
            {...register("address")}
            id="address"
            rows={3}
            autoComplete="street-address"
            placeholder="Office address as on your registration documents"
            className={`hw-input${errors.address ? " hw-input-err" : ""}`}
          />
          {errors.address && (
            <span className="hw-err-msg">{errors.address.message}</span>
          )}
        </div>

        <div className="hw-field hw-mt-lg">
          <span className="hw-label" id="areas-label">
            Areas of operation <span className="hw-req">*</span>
          </span>
          <div
            className="hw-chip-row"
            role="group"
            aria-labelledby="areas-label"
          >
            {provinces.data?.map((p) => {
              const on = areas.some((a) => a.admin1 === p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleArea(p.id, p.name)}
                  className={`hw-chip${on ? " hw-chip-on" : ""}`}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
          <span className="hw-hint">
            Select every province or area where you deliver services.
          </span>
          {errors.serviceAreas && (
            <span className="hw-err-msg">
              {errors.serviceAreas.message ??
                "Choose at least one area of operation"}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
