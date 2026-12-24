"use client";

import React from "react";
import { X } from "lucide-react";

export type ChipVariant =
  | "outline"
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "error"
  | "info"
  | "neutral";

export type ChipSize = "xs" | "sm" | "md";

export interface ChipProps {
  children: React.ReactNode;
  variant?: ChipVariant;
  size?: ChipSize;
  active?: boolean;
  icon?: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onRemove?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  className?: string;
  title?: string;
}

const SIZE_CLASSES: Record<ChipSize, string> = {
  xs: "px-2 py-0.5 text-[11px] gap-1 min-h-6",
  sm: "px-2.5 py-1 text-xs gap-1.5 min-h-7",
  md: "px-3 py-1.5 text-sm gap-2 min-h-8",
};

const PASSIVE_VARIANT_CLASSES: Record<ChipVariant, string> = {
  outline: "bg-base-100 text-base-content border border-base-content/20",
  primary: "bg-primary/12 text-primary border border-primary/25",
  secondary: "bg-secondary/12 text-base-content border border-secondary/25",
  success: "bg-success/12 text-success border border-success/25",
  warning: "bg-warning/15 text-warning border border-warning/30",
  error: "bg-error/12 text-error border border-error/25",
  info: "bg-info/12 text-info border border-info/25",
  neutral: "bg-base-200 text-base-content/80 border border-base-content/15",
};

export const Chip: React.FC<ChipProps> = ({
  children,
  variant = "outline",
  size = "sm",
  active = false,
  icon,
  onClick,
  onRemove,
  disabled = false,
  className = "",
  title,
}) => {
  const baseClasses =
    "inline-flex shrink-0 items-center justify-center rounded-full font-semibold whitespace-nowrap transition-all select-none";

  const stateClasses = active
    ? "bg-primary text-primary-content border border-primary shadow-xs"
    : PASSIVE_VARIANT_CLASSES[variant];

  const interactiveClasses = onClick
    ? `cursor-pointer ${
        active
          ? "hover:bg-primary/90"
          : "hover:border-primary/50 hover:text-primary hover:bg-primary/5"
      }`
    : "";

  const combined = `${baseClasses} ${SIZE_CLASSES[size]} ${stateClasses} ${interactiveClasses} ${
    disabled ? "opacity-50 pointer-events-none" : ""
  } ${className}`;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        title={title}
        className={combined}
      >
        {icon && (
          <span className="inline-flex items-center shrink-0">{icon}</span>
        )}
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          {children}
        </span>
      </button>
    );
  }

  return (
    <span title={title} className={combined}>
      {icon && (
        <span className="inline-flex items-center shrink-0">{icon}</span>
      )}
      <span className="inline-flex items-center gap-1 whitespace-nowrap">
        {children}
      </span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          aria-label="Remove"
          className="ml-0.5 rounded-full p-0.5 hover:bg-error/15 hover:text-error transition-colors"
        >
          <X size={11} />
        </button>
      )}
    </span>
  );
};
