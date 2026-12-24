"use client";

import React from "react";
import { Search, X } from "lucide-react";

export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  placeholder?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

const SIZE_CLASSES: Record<NonNullable<SearchBarProps["size"]>, string> = {
  sm: "h-9 text-sm pl-9 pr-8 rounded-xl",
  md: "h-10 text-sm pl-10 pr-9 rounded-xl",
  lg: "h-11 text-base pl-11 pr-10 rounded-2xl",
};

const ICON_SIZES: Record<NonNullable<SearchBarProps["size"]>, number> = {
  sm: 15,
  md: 16,
  lg: 18,
};

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  onClear,
  placeholder = "Search...",
  size = "sm",
  className = "",
  disabled = false,
  ariaLabel,
}) => {
  const handleClear = () => {
    if (onClear) {
      onClear();
    } else {
      onChange("");
    }
  };

  return (
    <div className={`relative flex items-center ${className}`}>
      <Search
        size={ICON_SIZES[size]}
        className="absolute left-3 z-10 text-base-content/50 pointer-events-none shrink-0"
      />
      <input
        type="text"
        role="searchbox"
        inputMode="search"
        value={value}
        disabled={disabled}
        aria-label={ariaLabel || placeholder}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`input input-bordered w-full bg-base-100 border-base-content/20 focus:border-primary focus:outline-none ${SIZE_CLASSES[size]}`}
      />
      {value && !disabled && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute right-2.5 z-10 p-0.5 rounded-md text-base-content/50 hover:text-base-content hover:bg-base-200 transition-colors"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
};
