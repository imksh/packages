"use client";

import React from "react";
const VARIANT_CLASSES = {
  primary: "badge-primary",
  secondary: "badge-secondary",
  accent: "badge-accent",
  info: "badge-info",
  success: "badge-success",
  warning: "badge-warning",
  error: "badge-error",
  neutral: "badge-neutral",
};
const SIZE_CLASSES = {
  xs: "badge-xs text-[10px]",
  sm: "badge-sm text-xs",
  md: "text-xs",
  lg: "badge-lg text-sm",
};

/**
 * Theme-aware status badge matching mobile `Badge` props (`label`, `variant`, `size`, `soft`).
 */
export const Badge = ({
  label,
  children,
  variant = "primary",
  size = "sm",
  soft = false,
  outline = false,
  dot = false,
  className = "",
}) => {
  const classes = [
    "badge font-semibold inline-flex items-center gap-1.5",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    soft ? "badge-soft" : "",
    outline ? "badge-outline" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <span className={classes}>
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />}
      {label ?? children}
    </span>
  );
};
export default Badge;
