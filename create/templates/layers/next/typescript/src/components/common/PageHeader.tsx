"use client";

import React from "react";
import { Badge, type BadgeVariant } from "./Badge";

export interface PageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  badgeVariant?: BadgeVariant;
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Standardized page header with title, subtitle, optional status badge, and actions.
 */
export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  badge,
  badgeVariant = "primary",
  actions,
  className = "",
}) => {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-base-200 ${className}`}
    >
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-base-content">
            {title}
          </h1>
          {badge && (
            <Badge label={badge} variant={badgeVariant} size="sm" soft />
          )}
        </div>
        {subtitle && (
          <p className="text-xs sm:text-sm text-base-content/65 max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
};

export default PageHeader;
