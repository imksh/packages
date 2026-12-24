"use client";

import React from "react";

export interface FormFieldProps {
  label?: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
  error?: React.ReactNode;
  hint?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/**
 * Standardized form field wrapper providing consistent label, required mark,
 * inline error message, and helper text spacing across inputs and pickers.
 */
export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  required = false,
  error,
  hint,
  action,
  className = "",
  children,
}) => {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {(label || action) && (
        <div className="flex items-center justify-between gap-2">
          {label ? (
            <label
              htmlFor={htmlFor}
              className="text-xs font-semibold text-base-content/80 flex items-center gap-1"
            >
              <span>{label}</span>
              {required && (
                <span className="text-error" aria-hidden="true">
                  *
                </span>
              )}
            </label>
          ) : (
            <span />
          )}
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}

      {children}

      {error ? (
        <p className="text-xs font-medium text-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-base-content/55">{hint}</p>
      ) : null}
    </div>
  );
};

export default FormField;
