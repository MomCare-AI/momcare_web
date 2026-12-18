"use client";

import { useForm } from "react-hook-form";
import { filtered, keepName, keepPhone } from "@/shared/lib/validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { step1Schema, type Step1Data } from "./hwSchemas";
import { SelectField } from "@/shared/ui/SelectField";

interface Props {
  defaultValues?: Partial<Step1Data>;
  onSubmit: (data: Step1Data) => void;
}

export default function HwStep1Personal({ defaultValues, onSubmit }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Step1Data>({
    resolver: zodResolver(step1Schema),
    // Flag a mistake as soon as the user leaves the field, then keep
    // re-checking as they correct it.
    mode: "onTouched",
    defaultValues,
  });

  return (
    <div>
      <div className="hw-step-head">
        <span className="hw-eyebrow">Step 1 — Account Setup</span>
        <h1 className="hw-title">Create your owner account</h1>
        <p className="hw-desc">
          Register yourself as the hospital or organization owner. You can sign
          in once the MomCare team approves your hospital.
        </p>
      </div>

      <form id="hw-step-form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="hw-grid-2">
          <div className="hw-field">
            <label className="hw-label" htmlFor="hw-firstName">
              First name <span className="hw-req">*</span>
            </label>
            <input
              maxLength={60}
              id="hw-firstName"
              {...filtered(register("firstName"), keepName)}
              type="text"
              autoComplete="given-name"
              placeholder="John"
              className={`hw-input${errors.firstName ? " hw-input-err" : ""}`}
            />
            {errors.firstName && (
              <span className="hw-err-msg">{errors.firstName.message}</span>
            )}
          </div>
          <div className="hw-field">
            <label className="hw-label" htmlFor="hw-lastName">
              Last name <span className="hw-req">*</span>
            </label>
            <input
              maxLength={60}
              id="hw-lastName"
              {...filtered(register("lastName"), keepName)}
              type="text"
              autoComplete="family-name"
              placeholder="Smith"
              className={`hw-input${errors.lastName ? " hw-input-err" : ""}`}
            />
            {errors.lastName && (
              <span className="hw-err-msg">{errors.lastName.message}</span>
            )}
          </div>
        </div>

        <div className="hw-field hw-mt">
          <label className="hw-label" htmlFor="hw-email">
            Email address <span className="hw-req">*</span>
          </label>
          <input
            id="hw-email"
            {...register("email")}
            type="email"
            autoComplete="username"
            placeholder="owner@yourhospital.com"
            className={`hw-input${errors.email ? " hw-input-err" : ""}`}
          />
          <span className="hw-hint">
            You will sign in with this email. We send a verification link to it.
          </span>
          {errors.email && (
            <span className="hw-err-msg">{errors.email.message}</span>
          )}
        </div>

        <div className="hw-grid-2 hw-mt-lg">
          <div className="hw-field">
            <label className="hw-label" htmlFor="hw-password">
              Password <span className="hw-req">*</span>
            </label>
            <input
              id="hw-password"
              {...register("password")}
              type="password"
              autoComplete="new-password"
              placeholder="Min. 8 characters"
              className={`hw-input${errors.password ? " hw-input-err" : ""}`}
            />
            <span className="hw-hint">
              Min length + uppercase + number required.
            </span>
            {errors.password && (
              <span className="hw-err-msg">{errors.password.message}</span>
            )}
          </div>
          <div className="hw-field">
            <label className="hw-label" htmlFor="hw-confirmPassword">
              Confirm password <span className="hw-req">*</span>
            </label>
            <input
              id="hw-confirmPassword"
              {...register("confirmPassword")}
              type="password"
              autoComplete="new-password"
              placeholder="Repeat password"
              className={`hw-input${errors.confirmPassword ? " hw-input-err" : ""}`}
            />
            <span className="hw-hint">Type the same password again.</span>
            {errors.confirmPassword && (
              <span className="hw-err-msg">
                {errors.confirmPassword.message}
              </span>
            )}
          </div>
        </div>

        <div className="hw-grid-2 hw-mt-lg">
          <div className="hw-field">
            <label className="hw-label" htmlFor="hw-phoneNumber">
              Phone number
            </label>
            <input
              id="hw-phoneNumber"
              {...filtered(register("phoneNumber"), keepPhone)}
              type="tel"
              placeholder="+1 555 000 0000"
              className="hw-input"
            />
            <span className="hw-hint">
              Optional. Digits only, with a leading + for a country code.
            </span>
          </div>
          <div className="hw-field">
            <label className="hw-label" htmlFor="hw-gender">
              Gender
            </label>
            <SelectField
              id="hw-gender"
              {...register("gender")}
              className="hw-input hw-select"
              defaultValue=""
            >
              <option value="">Prefer not to say</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
              <option value="unknown">Unknown</option>
            </SelectField>
            {errors.gender && (
              <span className="hw-err-msg">{errors.gender.message}</span>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
