"use client";

import React from "react";
import { FormField } from "./FormField";

export interface SliderProps {
  value: number;
  onChange?: (value: number) => void;
  /** Alias for `onChange` matching mobile `Slider` API */
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  minimumValue?: number;
  maximumValue?: number;
  step?: number;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  showValue?: boolean;
  unit?: string;
  disabled?: boolean;
  size?: "xs" | "sm" | "md" | "lg";
  variant?: "primary" | "secondary" | "accent" | "success" | "warning" | "error";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<SliderProps["size"]>, string> = {
  xs: "range-xs",
  sm: "range-sm",
  md: "range-md",
  lg: "range-lg",
};

const VARIANT_CLASSES: Record<NonNullable<SliderProps["variant"]>, string> = {
  primary: "range-primary",
  secondary: "range-secondary",
  accent: "range-accent",
  success: "range-success",
  warning: "range-warning",
  error: "range-error",
};

/**
 * Range slider matching FlyonUI styling and supporting both web (`min`/`max`/`onChange`)
 * and mobile (`minimumValue`/`maximumValue`/`onValueChange`) prop names.
 */
export const Slider: React.FC<SliderProps> = ({
  value,
  onChange,
  onValueChange,
  min,
  max,
  minimumValue = 0,
  maximumValue = 100,
  step = 1,
  label,
  hint,
  showValue = true,
  unit = "",
  disabled = false,
  size = "sm",
  variant = "primary",
  className = "",
}) => {
  const resolvedMin = min ?? minimumValue;
  const resolvedMax = max ?? maximumValue;

  const handleValueChange = (next: number) => {
    onChange?.(next);
    onValueChange?.(next);
  };

  const rangeEl = (
    <input
      type="range"
      min={resolvedMin}
      max={resolvedMax}
      step={step}
      value={value}
      disabled={disabled}
      onChange={(e) => handleValueChange(Number(e.target.value))}
      className={`range w-full ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      }`}
    />
  );

  const valueDisplay = showValue ? (
    <span className="text-xs font-semibold text-primary tabular-nums">
      {value}
      {unit}
    </span>
  ) : undefined;

  if (label || hint || valueDisplay) {
    return (
      <FormField
        label={label}
        hint={hint}
        action={valueDisplay}
        className={className}
      >
        {rangeEl}
      </FormField>
    );
  }

  return <div className={className}>{rangeEl}</div>;
};

export default Slider;
