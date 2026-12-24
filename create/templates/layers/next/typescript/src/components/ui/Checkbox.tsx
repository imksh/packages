"use client";

import React, { useEffect, useRef } from "react";

export type CheckboxSize = "xs" | "sm" | "md" | "lg";
export type CheckboxVariant =
  | "primary"
  | "secondary"
  | "accent"
  | "info"
  | "success"
  | "warning"
  | "error";

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
  indeterminate?: boolean;
  size?: CheckboxSize;
  variant?: CheckboxVariant;
  className?: string;
  id?: string;
}

const SIZE_CLASSES: Record<CheckboxSize, string> = {
  xs: "checkbox-xs",
  sm: "checkbox-sm",
  md: "checkbox-md",
  lg: "checkbox-lg",
};

const VARIANT_CLASSES: Record<CheckboxVariant, string> = {
  primary: "checkbox-primary",
  secondary: "checkbox-secondary",
  accent: "checkbox-accent",
  info: "checkbox-info",
  success: "checkbox-success",
  warning: "checkbox-warning",
  error: "checkbox-error",
};

/**
 * Accessible FlyonUI checkbox with optional label, description, and indeterminate state.
 */
export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  indeterminate = false,
  size = "sm",
  variant = "primary",
  className = "",
  id,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <label
      htmlFor={id}
      className={`inline-flex items-start gap-2.5 select-none ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      } ${className}`}
    >
      <input
        ref={inputRef}
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className={`checkbox mt-0.5 shrink-0 ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]}`}
      />
      {(label || description) && (
        <span className="flex flex-col">
          {label && (
            <span className="text-sm font-medium text-base-content leading-snug">
              {label}
            </span>
          )}
          {description && (
            <span className="text-xs text-base-content/60 leading-snug">
              {description}
            </span>
          )}
        </span>
      )}
    </label>
  );
};

export default Checkbox;
