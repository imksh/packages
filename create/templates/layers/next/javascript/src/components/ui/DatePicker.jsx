"use client";

import React from "react";
import { Calendar } from "lucide-react";
import { Input } from "./Input";
import { FormField } from "./FormField";
/**
 * Styled date/time picker input integrated with `FormField` validation and bounds.
 */
export const DatePicker = ({
  value,
  onChange,
  label,
  error,
  hint,
  required = false,
  min,
  max,
  mode = "date",
  size = "md",
  disabled = false,
  className = "",
  id,
}) => {
  const inputEl = (
    <Input
      id={id}
      type={mode}
      value={value}
      min={min}
      max={max}
      size={size}
      disabled={disabled}
      required={required}
      icon={<Calendar size={15} />}
      onChange={(e) => onChange(e.target.value)}
      className={error ? "input-error" : ""}
      aria-invalid={Boolean(error) || undefined}
    />
  );
  if (label || error || hint) {
    return (
      <FormField
        label={label}
        htmlFor={id}
        required={required}
        error={error}
        hint={hint}
        className={className}
      >
        {inputEl}
      </FormField>
    );
  }
  return <div className={className}>{inputEl}</div>;
};
export default DatePicker;
