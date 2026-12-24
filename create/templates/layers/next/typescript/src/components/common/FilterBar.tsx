"use client";

import React from "react";
import { RotateCcw } from "lucide-react";
import { SearchBar } from "./SearchBar";
import { Chip } from "./Chip";

export interface FilterOption {
  label: React.ReactNode;
  value: string;
  count?: number;
}

export interface FilterBarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: FilterOption[];
  activeFilter?: string;
  onFilterChange?: (value: string) => void;
  onReset?: () => void;
  showReset?: boolean;
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Composable list/table toolbar combining `SearchBar`, `Chip` filter pills,
 * optional reset button, and custom right-side actions.
 */
export const FilterBar: React.FC<FilterBarProps> = ({
  search = "",
  onSearchChange,
  searchPlaceholder = "Search...",
  filters,
  activeFilter,
  onFilterChange,
  onReset,
  showReset = false,
  actions,
  className = "",
}) => {
  const hasFilters = Boolean(filters && filters.length > 0);
  const canReset =
    Boolean(onReset) && (showReset || Boolean(search.trim()));

  return (
    <div
      className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
        {onSearchChange && (
          <SearchBar
            value={search}
            onChange={onSearchChange}
            placeholder={searchPlaceholder}
            className="w-full sm:max-w-xs"
          />
        )}

        {hasFilters && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0 no-scrollbar">
            {filters!.map((filter) => (
              <Chip
                key={filter.value}
                size="sm"
                active={activeFilter === filter.value}
                onClick={() => onFilterChange?.(filter.value)}
              >
                <span>{filter.label}</span>
                {filter.count !== undefined && (
                  <span className="opacity-70 text-[11px] tabular-nums">
                    ({filter.count})
                  </span>
                )}
              </Chip>
            ))}
          </div>
        )}
      </div>

      {(canReset || actions) && (
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {canReset && (
            <button
              type="button"
              onClick={onReset}
              className="btn btn-sm btn-ghost gap-1.5 text-base-content/70"
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          )}
          {actions}
        </div>
      )}
    </div>
  );
};

export default FilterBar;
