"use client";

import React from "react";
import { Inbox } from "lucide-react";

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

/**
 * Reusable zero-data / empty-search placeholder with icon, copy, and action slots.
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  secondaryAction,
  compact = false,
  className = "",
}) => {
  return (
    <div
      className={`w-full rounded-2xl border border-dashed border-base-300 bg-base-200/30 flex flex-col items-center justify-center text-center ${
        compact ? "px-4 py-7" : "px-6 py-12"
      } ${className}`}
    >
      <div
        className={`${
          compact ? "w-10 h-10" : "w-12 h-12"
        } rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3`}
      >
        {icon ?? <Inbox className={compact ? "w-5 h-5" : "w-6 h-6"} />}
      </div>

      <h3
        className={`${
          compact ? "text-sm" : "text-base"
        } font-bold text-base-content`}
      >
        {title}
      </h3>

      {description && (
        <p className="text-xs sm:text-sm text-base-content/60 max-w-md mt-1 leading-relaxed">
          {description}
        </p>
      )}

      {(action || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
};

export default EmptyState;
