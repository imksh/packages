"use client";

import React from "react";

export interface SectionProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

/**
 * Structured page section with optional title, description, and right-aligned actions.
 */
export const Section: React.FC<SectionProps> = ({
  title,
  description,
  actions,
  children,
  className = "",
  bodyClassName = "",
}) => {
  return (
    <section className={`space-y-4 ${className}`}>
      {(title || description || actions) && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="min-w-0">
            {title && (
              <h2 className="text-base sm:text-lg font-bold text-base-content tracking-tight">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-xs sm:text-sm text-base-content/60 mt-0.5">
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {actions}
            </div>
          )}
        </div>
      )}

      <div className={bodyClassName}>{children}</div>
    </section>
  );
};

export default Section;
