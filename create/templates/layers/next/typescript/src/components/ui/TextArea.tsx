"use client";

import React, { TextareaHTMLAttributes, useEffect, useRef } from "react";
import { FormField } from "./FormField";

export interface TextAreaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: React.ReactNode;
  error?: React.ReactNode;
  hint?: React.ReactNode;
  size?: "xs" | "sm" | "md" | "lg";
  autoResize?: boolean;
  showCount?: boolean;
  containerClassName?: string;
}

const SIZE_CLASSES: Record<NonNullable<TextAreaProps["size"]>, string> = {
  xs: "textarea-xs text-xs",
  sm: "textarea-sm text-sm",
  md: "text-sm",
  lg: "textarea-lg text-base",
};

/**
 * Multi-line text input matching FlyonUI `Input` styling, with optional
 * auto-resize, character counter, and FormField integration.
 */
export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(
  (
    {
      label,
      error,
      hint,
      size = "md",
      autoResize = false,
      showCount = false,
      required,
      maxLength,
      value,
      defaultValue,
      onChange,
      className = "",
      containerClassName = "",
      id,
      rows = 3,
      ...props
    },
    ref,
  ) => {
    const innerRef = useRef<HTMLTextAreaElement | null>(null);

    const setRefs = (el: HTMLTextAreaElement | null) => {
      innerRef.current = el;
      if (typeof ref === "function") {
        ref(el);
      } else if (ref) {
        ref.current = el;
      }
    };

    const currentLength =
      typeof value === "string"
        ? value.length
        : typeof defaultValue === "string"
          ? defaultValue.length
          : 0;

    useEffect(() => {
      if (!autoResize || !innerRef.current) return;
      const el = innerRef.current;
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    }, [autoResize, value]);

    const textareaEl = (
      <textarea
        ref={setRefs}
        id={id}
        rows={rows}
        value={value}
        defaultValue={defaultValue}
        maxLength={maxLength}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        onChange={(e) => {
          if (autoResize && innerRef.current) {
            innerRef.current.style.height = "auto";
            innerRef.current.style.height = `${innerRef.current.scrollHeight}px`;
          }
          onChange?.(e);
        }}
        className={`textarea textarea-bordered w-full bg-base-100 border-base-content/20 focus:border-primary focus:outline-none ${SIZE_CLASSES[size]} ${
          error ? "textarea-error border-error" : ""
        } ${autoResize ? "resize-none overflow-hidden" : ""} ${className}`}
        {...props}
      />
    );

    const counterNode =
      showCount || maxLength !== undefined ? (
        <span className="text-[11px] font-medium text-base-content/50 tabular-nums">
          {currentLength}
          {maxLength !== undefined ? ` / ${maxLength}` : ""}
        </span>
      ) : undefined;

    if (label || error || hint || counterNode) {
      return (
        <FormField
          label={label}
          htmlFor={id}
          required={required}
          error={error}
          hint={hint}
          action={counterNode}
          className={containerClassName}
        >
          {textareaEl}
        </FormField>
      );
    }

    return textareaEl;
  },
);

TextArea.displayName = "TextArea";

export default TextArea;
