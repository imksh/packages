"use client";

import React from "react";

export type BadgeVariant =
  | "primary"
  | "secondary"
  | "accent"
  | "info"
  | "success"
  | "warning"
  | "error"
  | "neutral";

export type BadgeSize = "xs" | "sm" | "md" | "lg";

export interface BadgeProps {
  label?: React.ReactNode;
  children?: React.ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  soft?: boolean;
  outline?: boolean;
  dot?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  primary: "badge-primary",
  secondary: "badge-secondary",
  accent: "badge-accent",
  info: "badge-info",
  success: "badge-success",
  warning: "badge-warning",
  error: "badge-error",
  neutral: "badge-neutral",
};

const SIZE_CLASSES: Record<BadgeSize, string> = {
  xs: "badge-xs text-[10px]",
  sm: "badge-sm text-xs",
  md: "text-xs",
  lg: "badge-lg text-sm",
};

/**
 * Theme-aware status badge matching mobile `Badge` props (`label`, `variant`, `size`, `soft`).
 */
export const Badge: React.FC<BadgeProps> = ({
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
