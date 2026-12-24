"use client";

import React from "react";

export interface SpinnerProps {
  size?: "xs" | "sm" | "md" | "lg";
  variant?: "spinner" | "dots" | "ring";
  label?: React.ReactNode;
  centered?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<SpinnerProps["size"]>, string> = {
  xs: "loading-xs",
  sm: "loading-sm",
  md: "loading-md",
  lg: "loading-lg",
};

const VARIANT_CLASSES: Record<NonNullable<SpinnerProps["variant"]>, string> = {
  spinner: "loading-spinner",
  dots: "loading-dots",
  ring: "loading-ring",
};

/**
 * Lightweight inline or centered loading indicator.
 */
export const Spinner: React.FC<SpinnerProps> = ({
  size = "md",
  variant = "spinner",
  label,
  centered = false,
  className = "",
}) => {
  const content = (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span
        role="status"
        aria-label={typeof label === "string" ? label : "Loading"}
        className={`loading text-primary ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]}`}
      />
      {label && (
        <span className="text-sm font-medium text-base-content/70">
          {label}
        </span>
      )}
    </span>
  );

  if (centered) {
    return (
      <div className="w-full py-10 flex items-center justify-center">
        {content}
      </div>
    );
  }

  return content;
};

export default Spinner;
