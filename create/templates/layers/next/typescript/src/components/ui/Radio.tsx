"use client";

import React from "react";
import { FormField } from "./FormField";

export interface RadioOption {
  label: React.ReactNode;
  value: string;
  description?: React.ReactNode;
  disabled?: boolean;
}

export type RadioSize = "xs" | "sm" | "md" | "lg";
export type RadioVariant =
  | "primary"
  | "secondary"
  | "accent"
  | "info"
  | "success"
  | "warning"
  | "error";

export interface RadioGroupProps {
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: RadioOption[];
  label?: React.ReactNode;
  error?: React.ReactNode;
  hint?: React.ReactNode;
  required?: boolean;
  orientation?: "vertical" | "horizontal";
  size?: RadioSize;
  variant?: RadioVariant;
  disabled?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<RadioSize, string> = {
  xs: "radio-xs",
  sm: "radio-sm",
  md: "radio-md",
  lg: "radio-lg",
};

const VARIANT_CLASSES: Record<RadioVariant, string> = {
  primary: "radio-primary",
  secondary: "radio-secondary",
  accent: "radio-accent",
  info: "radio-info",
  success: "radio-success",
  warning: "radio-warning",
  error: "radio-error",
};

/**
 * Accessible radio group supporting vertical or horizontal layouts and option descriptions.
 */
export const RadioGroup: React.FC<RadioGroupProps> = ({
  name,
  value,
  onChange,
  options,
  label,
  error,
  hint,
  required = false,
  orientation = "vertical",
  size = "sm",
  variant = "primary",
  disabled = false,
  className = "",
}) => {
  const groupContent = (
    <div
      role="radiogroup"
      className={`flex ${
        orientation === "horizontal"
          ? "flex-row flex-wrap gap-4"
          : "flex-col gap-2.5"
      }`}
    >
      {options.map((option) => {
        const isDisabled = disabled || Boolean(option.disabled);
        const isChecked = value === option.value;

        return (
          <label
            key={option.value}
            className={`inline-flex items-start gap-2.5 select-none ${
              isDisabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={isChecked}
              disabled={isDisabled}
              onChange={() => {
                if (!isDisabled) onChange(option.value);
              }}
              className={`radio mt-0.5 shrink-0 ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]}`}
            />
            <span className="flex flex-col">
              <span className="text-sm font-medium text-base-content leading-snug">
                {option.label}
              </span>
              {option.description && (
                <span className="text-xs text-base-content/60 leading-snug">
                  {option.description}
                </span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );

  if (label || error || hint) {
    return (
      <FormField
        label={label}
        required={required}
        error={error}
        hint={hint}
        className={className}
      >
        {groupContent}
      </FormField>
    );
  }

  return <div className={className}>{groupContent}</div>;
};

export default RadioGroup;
