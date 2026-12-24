"use client";

import React from "react";
const POSITION_CLASSES = {
  top: "tooltip-top",
  bottom: "tooltip-bottom",
  left: "tooltip-left",
  right: "tooltip-right",
};

/**
 * Lightweight hover/focus tooltip wrapper using FlyonUI `tooltip` utilities.
 */
export const Tooltip = ({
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
