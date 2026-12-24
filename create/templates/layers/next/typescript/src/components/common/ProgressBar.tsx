"use client";

import React from "react";

export type ProgressBarVariant =
  | "primary"
  | "secondary"
  | "accent"
  | "info"
  | "success"
  | "warning"
  | "error";

export interface ProgressBarProps {
  /** Progress percentage from 0 to 100 */
  progress: number;
  label?: React.ReactNode;
  showPercentage?: boolean;
  size?: "xs" | "sm" | "md" | "lg";
  variant?: ProgressBarVariant;
  className?: string;
}

const HEIGHT_CLASSES: Record<NonNullable<ProgressBarProps["size"]>, string> = {
  xs: "h-1",
  sm: "h-2",
  md: "h-2.5",
  lg: "h-3.5",
};

const VARIANT_CLASSES: Record<ProgressBarVariant, string> = {
  primary: "progress-primary",
  secondary: "progress-secondary",
  accent: "progress-accent",
  info: "progress-info",
  success: "progress-success",
  warning: "progress-warning",
  error: "progress-error",
};

/**
 * Animated linear progress bar with optional label and percentage readout.
 */
export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  label,
  showPercentage = true,
  size = "sm",
  variant = "primary",
  className = "",
}) => {
  const clamped = Math.min(100, Math.max(0, progress));

  return (
    <div className={`w-full space-y-1.5 ${className}`}>
      {(label || showPercentage) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-base-content truncate">
            {label}
          </span>
          {showPercentage && (
            <span className="font-semibold text-base-content/65 tabular-nums shrink-0">
              {Math.round(clamped)}%
            </span>
          )}
        </div>
      )}
      <progress
        className={`progress w-full ${HEIGHT_CLASSES[size]} ${VARIANT_CLASSES[variant]}`}
        value={clamped}
        max={100}
      />
    </div>
  );
};

export default ProgressBar;
