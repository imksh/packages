"use client";

import React from "react";

export interface CardProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  padding?: "none" | "sm" | "md" | "lg";
  hoverable?: boolean;
  onClick?: () => void;
  className?: string;
  bodyClassName?: string;
}

const PADDING_CLASSES: Record<NonNullable<CardProps["padding"]>, string> = {
  none: "",
  sm: "p-3 sm:p-4",
  md: "p-4 sm:p-5",
  lg: "p-5 sm:p-6",
};

/**
 * Structured card container with optional header, action slot, footer, and hover state.
 */
export const Card: React.FC<CardProps> = ({
  title,
  subtitle,
  headerActions,
  footer,
  children,
  padding = "md",
  hoverable = false,
  onClick,
  className = "",
  bodyClassName = "",
}) => {
  const hasHeader = Boolean(title || subtitle || headerActions);

  return (
    <div
      onClick={onClick}
      className={`rounded-2xl bg-base-100 border border-base-300 shadow-xs overflow-hidden transition-all duration-200 ${
        hoverable || onClick
          ? "hover:border-primary/40 hover:shadow-md"
          : ""
      } ${onClick ? "cursor-pointer" : ""} ${className}`}
    >
      {hasHeader && (
        <div className="px-4 sm:px-5 py-3.5 border-b border-base-200 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h3 className="text-base font-bold text-base-content truncate">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-xs text-base-content/60 mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
          {headerActions && (
            <div className="flex items-center gap-2 shrink-0">
              {headerActions}
            </div>
          )}
        </div>
      )}

      <div className={`${PADDING_CLASSES[padding]} ${bodyClassName}`}>
        {children}
      </div>

      {footer && (
        <div className="px-4 sm:px-5 py-3 border-t border-base-200 bg-base-200/30">
          {footer}
        </div>
      )}
    </div>
  );
};

export default Card;
