"use client";

import React from "react";
/**
 * Clean horizontal or vertical divider with optional centered label.
 */
export const Divider = ({
  label,
  orientation = "horizontal",
  className = "",
}) => {
  if (orientation === "vertical") {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        className={`w-px self-stretch bg-base-300 ${className}`}
      />
    );
  }
  if (label) {
    return (
      <div
        role="separator"
        className={`divider text-xs font-medium text-base-content/50 my-2 ${className}`}
      >
        {label}
      </div>
    );
  }
  return (
    <hr
      role="separator"
      className={`border-0 border-t border-base-300 my-2 ${className}`}
    />
  );
};
export default Divider;
