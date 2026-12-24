"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { CornerDownLeft, Search } from "lucide-react";
import { navigation } from "../../config/navigation";
import { useProgressRouter } from "../../hooks/useProgressRouter";
import { useModalBackHandler } from "../../hooks/useModalBackHandler";
import { useUiStore } from "../../store/useUiStore";

export interface CommandItem {
  id: string;
  label: string;
  subtitle?: string;
  keywords?: string[];
  icon?: React.ReactNode;
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  extraItems?: CommandItem[];
  placeholder?: string;
}

/**
 * Global `Cmd+K` / `Ctrl+K` quick launcher wired to `src/config/navigation.ts`
 * and `useProgressRouter` for instant keyboard route jumping.
 */
export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open: controlledOpen,
  onOpenChange,
  extraItems = [],
  placeholder = "Jump to page or action...",
}) => {
  const router = useProgressRouter();
  const setModalOpen = useUiStore((s) => s.setModalOpen);
  const [internalOpen, setInternalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const setOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  useModalBackHandler(open, () => setOpen(false));

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      setModalOpen(true);
      return () => setModalOpen(false);
    }
  }, [open, setModalOpen]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  });

  const allItems = useMemo<CommandItem[]>(() => {
    const navItems: CommandItem[] = [];
    navigation.forEach((item) => {
      if (item.path) {
        const Icon = item.icon;
        navItems.push({
          id: `nav-${item.path}`,
          label: item.title,
          subtitle: item.path,
          icon: <Icon size={15} />,
          onSelect: () => router.push(item.path!),
        });
      }
      item.children?.forEach((child) => {
        const ChildIcon = child.icon;
        navItems.push({
          id: `nav-${child.path}`,
          label: `${item.title} / ${child.title}`,
          subtitle: child.path,
          icon: ChildIcon ? <ChildIcon size={15} /> : undefined,
          onSelect: () => router.push(child.path),
        });
      });
    });
    return [...navItems, ...extraItems];
  }, [extraItems, router]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter((item) => {
      const haystack = [
        item.label,
        item.subtitle || "",
        ...(item.keywords || []),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleSelect = (item: CommandItem) => {
    setOpen(false);
    item.onSelect();
  };

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      className="fixed inset-0 z-[10030] flex items-start justify-center pt-[14vh] p-4"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs"
        onClick={() => setOpen(false)}
      />

      <div
        className="relative w-full max-w-lg rounded-2xl border border-base-300 bg-base-100 shadow-2xl overflow-hidden animate-in zoom-in-95 fade-in duration-150"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            setOpen(false);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIndex((prev) =>
              filteredItems.length ? (prev + 1) % filteredItems.length : 0,
            );
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIndex((prev) =>
              filteredItems.length
                ? (prev - 1 + filteredItems.length) % filteredItems.length
                : 0,
            );
          } else if (e.key === "Enter" && filteredItems[activeIndex]) {
            e.preventDefault();
            handleSelect(filteredItems[activeIndex]);
          }
        }}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-base-200">
          <Search size={16} className="text-base-content/50 shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="w-full bg-transparent text-sm text-base-content outline-none placeholder:text-base-content/45"
          />
          <kbd className="kbd kbd-xs text-[10px]">ESC</kbd>
        </div>

        <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
          {filteredItems.length === 0 ? (
            <div className="py-8 text-center text-xs text-base-content/50">
              No matching commands or pages
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelect(item)}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left transition-colors ${
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-base-200 text-base-content"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.icon && (
                      <span className="shrink-0 opacity-80">{item.icon}</span>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">
                        {item.label}
                      </div>
                      {item.subtitle && (
                        <div className="text-[11px] opacity-60 truncate">
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                  </div>
                  {isActive && <CornerDownLeft size={14} className="shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default CommandPalette;
