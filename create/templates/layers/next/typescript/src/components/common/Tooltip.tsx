"use client";

import React from "react";

export interface TooltipProps {
  content: string;
  position?: "top" | "bottom" | "left" | "right";
  children: React.ReactNode;
  className?: string;
}

const POSITION_CLASSES: Record<NonNullable<TooltipProps["position"]>, string> = {
  top: "tooltip-top",
  bottom: "tooltip-bottom",
  left: "tooltip-left",
  right: "tooltip-right",
};

/**
 * Lightweight hover/focus tooltip wrapper using FlyonUI `tooltip` utilities.
 */
export const Tooltip: React.FC<TooltipProps> = ({
  content,
  position = "top",
  children,
  className = "",
}) => {
  if (!content) return <>{children}</>;

  return (
    <span
      className={`tooltip inline-flex ${POSITION_CLASSES[position]} ${className}`}
      data-tip={content}
    >
      {children}
    </span>
  );
};

export default Tooltip;
