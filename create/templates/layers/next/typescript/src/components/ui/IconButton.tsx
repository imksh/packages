"use client";

import React, { ButtonHTMLAttributes } from "react";
import { FiLoader } from "react-icons/fi";
import type { ButtonProps } from "./Button";

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon: React.ReactNode;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  shape?: "circle" | "square";
  soft?: boolean;
  isLoading?: boolean;
  ariaLabel: string;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  accent: "btn-accent",
  info: "btn-info",
  success: "btn-success",
  warning: "btn-warning",
  error: "btn-error",
  ghost: "btn-ghost",
  outline: "btn-outline",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  xs: "btn-xs",
  sm: "btn-sm",
  md: "",
  lg: "btn-lg",
};

/**
 * Compact square or circular icon-only button matching `Button` variants and sizes.
 */
export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  variant = "ghost",
  size = "md",
  shape = "circle",
  soft = false,
  isLoading = false,
  ariaLabel,
  className = "",
  disabled,
  type = "button",
  ...props
}) => {
  const classes = [
    "btn transition-all duration-200 shrink-0",
    shape === "circle" ? "btn-circle" : "btn-square",
    VARIANT_CLASSES[variant],
    soft ? "btn-soft" : "",
    SIZE_CLASSES[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      aria-label={ariaLabel}
      title={props.title || ariaLabel}
      disabled={isLoading || disabled}
      className={classes}
      {...props}
    >
      {isLoading ? <FiLoader className="animate-spin" /> : icon}
    </button>
  );
};

export default IconButton;
