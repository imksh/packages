"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { SearchBar } from "./SearchBar";
import { Chip } from "./Chip";
import { FormField } from "../ui/FormField";

export interface SearchablePickerProps<T> {
  label?: React.ReactNode;
  error?: React.ReactNode;
  hint?: React.ReactNode;
  required?: boolean;
  data: T[];
  value?: string;
  values?: string[];
  multiple?: boolean;
  onSelect?: (item: T) => void;
  onMultiChange?: (values: string[], items: T[]) => void;
  onClear?: () => void;
  labelExtractor: (item: T) => string;
  valueExtractor: (item: T) => string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  isLoading?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  onSearchChange?: (text: string) => void;
  disableLocalFilter?: boolean;
  renderOption?: (item: T, isSelected: boolean) => React.ReactNode;
  className?: string;
}

/**
 * Searchable single/multi-select dropdown matching the mobile `SearchablePicker` API
 * while adding desktop keyboard navigation, clearable state, and `Chip` tags.
 */
export function SearchablePicker<T>({
  label,
  error,
  hint,
  required = false,
  data,
  value = "",
  values = [],
  multiple = false,
  onSelect,
  onMultiChange,
  onClear,
  labelExtractor,
  valueExtractor,
  placeholder = "Select an option",
  searchPlaceholder = "Search...",
  emptyMessage = "No matching options",
  isLoading = false,
  disabled = false,
  clearable = true,
  onSearchChange,
  disableLocalFilter = false,
  renderOption,
  className = "",
}: SearchablePickerProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const selectedSingle = useMemo(
    () => data.find((item) => valueExtractor(item) === value),
    [data, value, valueExtractor],
  );

  const selectedMulti = useMemo(
    () => data.filter((item) => values.includes(valueExtractor(item))),
    [data, values, valueExtractor],
  );

  const filteredData = useMemo(() => {
    if (disableLocalFilter || !query.trim()) return data;
    const lower = query.toLowerCase();
    return data.filter((item) =>
      labelExtractor(item).toLowerCase().includes(lower),
    );
  }, [data, query, labelExtractor, disableLocalFilter]);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [query, open]);

  const handleQueryChange = (next: string) => {
    setQuery(next);
    onSearchChange?.(next);
  };

  const handlePickItem = (item: T) => {
    const itemVal = valueExtractor(item);
    if (multiple) {
      const exists = values.includes(itemVal);
      const nextValues = exists
        ? values.filter((v) => v !== itemVal)
        : [...values, itemVal];
      const nextItems = data.filter((d) =>
        nextValues.includes(valueExtractor(d)),
      );
      onMultiChange?.(nextValues, nextItems);
    } else {
      onSelect?.(item);
      setOpen(false);
      handleQueryChange("");
    }
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open && (e.key === "Enter" || e.key === " " || e.key === "ArrowDown")) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        filteredData.length ? (prev + 1) % filteredData.length : 0,
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        filteredData.length
          ? (prev - 1 + filteredData.length) % filteredData.length
          : 0,
      );
    } else if (e.key === "Enter" && filteredData[highlightedIdx]) {
      e.preventDefault();
      handlePickItem(filteredData[highlightedIdx]);
    }
  };

  const hasSelection = multiple ? selectedMulti.length > 0 : Boolean(selectedSingle);

  const pickerEl = (
    <div ref={containerRef} className="relative" onKeyDown={handleTriggerKeyDown}>
      <div
        role="combobox"
        tabIndex={disabled ? -1 : 0}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-disabled={disabled}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        className={`min-h-10 w-full rounded-xl border bg-base-100 px-3 py-1.5 flex items-center justify-between gap-2 transition-colors ${
          disabled
            ? "opacity-50 cursor-not-allowed border-base-300 bg-base-200/40"
            : error
              ? "border-error cursor-pointer"
              : open
                ? "border-primary ring-2 ring-primary/15 cursor-pointer"
                : "border-base-content/20 hover:border-base-content/35 cursor-pointer"
        }`}
      >
        <div className="flex-1 min-w-0 flex flex-wrap items-center gap-1.5">
          {multiple && selectedMulti.length > 0 ? (
            selectedMulti.map((item) => {
              const itemVal = valueExtractor(item);
              return (
                <Chip
                  key={itemVal}
                  size="xs"
                  variant="primary"
                  onRemove={(e) => {
                    e.stopPropagation();
                    handlePickItem(item);
                  }}
                >
                  {labelExtractor(item)}
                </Chip>
              );
            })
          ) : !multiple && selectedSingle ? (
            <span className="text-sm text-base-content truncate">
              {labelExtractor(selectedSingle)}
            </span>
          ) : (
            <span className="text-sm text-base-content/45 truncate">
              {placeholder}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {clearable && hasSelection && !disabled && (
            <button
              type="button"
              aria-label="Clear selection"
              onClick={(e) => {
                e.stopPropagation();
                if (multiple) {
                  onMultiChange?.([], []);
                } else {
                  onClear?.();
                }
              }}
              className="p-0.5 rounded-md text-base-content/45 hover:text-base-content hover:bg-base-200 transition-colors"
            >
              <X size={14} />
            </button>
          )}
          <ChevronDown
            size={16}
            className={`text-base-content/50 transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </div>
      </div>

      {open && (
        <div
          role="listbox"
          className="absolute z-50 mt-1.5 w-full rounded-xl border border-base-300 bg-base-100 shadow-xl overflow-hidden animate-in fade-in duration-150"
        >
          <div className="p-2 border-b border-base-200">
            <SearchBar
              value={query}
              onChange={handleQueryChange}
              placeholder={searchPlaceholder}
              size="sm"
            />
          </div>

          <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
            {isLoading ? (
              <div className="py-6 flex items-center justify-center">
                <span className="loading loading-spinner loading-sm text-primary" />
              </div>
            ) : filteredData.length === 0 ? (
              <div className="py-5 text-center text-xs text-base-content/50">
                {emptyMessage}
              </div>
            ) : (
              filteredData.map((item, idx) => {
                const itemVal = valueExtractor(item);
                const isSelected = multiple
                  ? values.includes(itemVal)
                  : itemVal === value;
                const isHighlighted = idx === highlightedIdx;

                return (
                  <button
                    key={itemVal}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handlePickItem(item)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? "bg-primary/10 text-primary font-semibold"
                        : isHighlighted
                          ? "bg-base-200 text-base-content"
                          : "hover:bg-base-200/70 text-base-content"
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      {renderOption ? (
                        renderOption(item, isSelected)
                      ) : (
                        <span className="truncate block">
                          {labelExtractor(item)}
                        </span>
                      )}
                    </div>
                    {isSelected && <Check size={15} className="shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (label || error || hint) {
    return (
      <FormField
        label={label}
        required={required}
        error={error}
        hint={hint}
        className={className}
      >
        {pickerEl}
      </FormField>
    );
  }

  return <div className={className}>{pickerEl}</div>;
}

export default SearchablePicker;
