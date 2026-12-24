"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Badge, type BadgeVariant } from "./Badge";

export interface AccordionProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  badgeVariant?: BadgeVariant;
  defaultOpen?: boolean;
  isOpen?: boolean;
  onToggle?: (open: boolean) => void;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

/**
 * Animated collapsible accordion supporting both controlled and uncontrolled state,
 * optional leading icon, subtitle, and status badge (matching mobile `Accordion`).
 */
export const Accordion: React.FC<AccordionProps> = ({
  title,
  subtitle,
  icon,
  badge,
  badgeVariant = "primary",
  defaultOpen = false,
  isOpen: controlledOpen,
  onToggle,
  children,
  className = "",
  bodyClassName = "",
}) => {
  const isControlled = controlledOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = isControlled ? controlledOpen : internalOpen;

  const handleToggle = () => {
    const next = !open;
    if (!isControlled) {
      setInternalOpen(next);
    }
    onToggle?.(next);
  };

  return (
    <div
      className={`rounded-2xl border border-base-300 bg-base-100 overflow-hidden ${className}`}
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-base-200/50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {icon && (
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              {icon}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-base-content truncate">
                {title}
              </span>
              {badge && (
                <Badge label={badge} variant={badgeVariant} size="xs" soft />
              )}
            </div>
            {subtitle && (
              <p className="text-xs text-base-content/60 truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <ChevronDown
          size={18}
          className={`text-base-content/60 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div
              className={`px-4 pb-4 pt-2 border-t border-base-200 text-sm text-base-content/85 ${bodyClassName}`}
            >
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Accordion;
