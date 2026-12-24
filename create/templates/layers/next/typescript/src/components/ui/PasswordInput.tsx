"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { Input, type InputProps } from "./Input";
import { FormField } from "./FormField";

export interface PasswordInputProps
  extends Omit<InputProps, "type" | "onClear"> {
  label?: React.ReactNode;
  error?: React.ReactNode;
  hint?: React.ReactNode;
  required?: boolean;
  showDefaultIcon?: boolean;
  containerClassName?: string;
}

/**
 * Password input extending `Input` with a visibility toggle button and optional
 * FormField label/error/hint wrapper.
 */
export const PasswordInput = React.forwardRef<
  HTMLInputElement,
  PasswordInputProps
>(
  (
    {
      label,
      error,
      hint,
      required,
      showDefaultIcon = true,
      icon,
      className = "",
      wrapperClassName = "",
      containerClassName = "",
      id,
      ...props
    },
    ref,
  ) => {
    const [visible, setVisible] = useState(false);

    const field = (
      <div className={`relative ${wrapperClassName}`}>
        <Input
          ref={ref}
          id={id}
          type={visible ? "text" : "password"}
          icon={icon !== undefined ? icon : showDefaultIcon ? <Lock size={16} /> : undefined}
          className={`pr-10 ${error ? "input-error" : ""} ${className}`}
          aria-invalid={Boolean(error) || undefined}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/50 hover:text-base-content transition-colors flex items-center justify-center z-10"
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    );

    if (label || error || hint) {
      return (
        <FormField
          label={label}
          htmlFor={id}
          required={required}
          error={error}
          hint={hint}
          className={containerClassName}
        >
          {field}
        </FormField>
      );
    }

    return field;
  },
);

PasswordInput.displayName = "PasswordInput";

export default PasswordInput;
