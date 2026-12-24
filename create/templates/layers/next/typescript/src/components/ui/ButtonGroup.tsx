"use client";

import React from "react";

export interface ButtonGroupProps {
  children: React.ReactNode;
  orientation?: "horizontal" | "vertical";
  attached?: boolean;
  spacing?: "none" | "xs" | "sm" | "md";
  className?: string;
}

const GAP_CLASSES: Record<NonNullable<ButtonGroupProps["spacing"]>, string> = {
  none: "gap-0",
  xs: "gap-1.5",
  sm: "gap-2",
  md: "gap-3",
};

/**
 * Groups multiple `Button` or `IconButton` elements horizontally or vertically,
 * with optional joined/attached segmented styling.
 */
export const ButtonGroup: React.FC<ButtonGroupProps> = ({
  children,
  orientation = "horizontal",
  attached = false,
  spacing = "sm",
  className = "",
}) => {
  if (attached) {
    return (
      <div
        role="group"
        className={`join ${
          orientation === "vertical" ? "join-vertical" : "join-horizontal"
        } ${className}`}
      >
        {React.Children.map(children, (child) =>
          React.isValidElement<{ className?: string }>(child)
            ? React.cloneElement(child, {
                className: `join-item ${child.props.className || ""}`.trim(),
              })
            : child,
        )}
      </div>
    );
  }

  return (
    <div
      role="group"
      className={`flex ${
        orientation === "vertical" ? "flex-col" : "flex-row flex-wrap items-center"
      } ${GAP_CLASSES[spacing]} ${className}`}
    >
      {children}
    </div>
  );
};

export default ButtonGroup;
