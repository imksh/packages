"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "../../utils/toast";

export interface CopyButtonProps {
  value: string;
  label?: React.ReactNode;
  copiedLabel?: React.ReactNode;
  showToast?: boolean;
  size?: "xs" | "sm" | "md";
  variant?: "ghost" | "outline" | "soft";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CopyButtonProps["size"]>, string> = {
  xs: "btn-xs",
  sm: "btn-sm",
  md: "",
};

/**
 * One-click copy-to-clipboard button with animated checkmark confirmation.
 */
export const CopyButton: React.FC<CopyButtonProps> = ({
  value,
  label,
  copiedLabel = "Copied",
  showToast = false,
  size = "xs",
  variant = "ghost",
  className = "",
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!value || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (showToast) {
        toast.success("Copied to clipboard");
      }
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const variantClass =
    variant === "outline"
      ? "btn-outline border-base-300"
      : variant === "soft"
        ? "btn-primary btn-soft"
        : "btn-ghost";

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Copied" : "Copy to clipboard"}
      title={copied ? "Copied" : "Copy"}
      className={`btn gap-1.5 ${SIZE_CLASSES[size]} ${variantClass} ${
        copied ? "text-success" : ""
      } ${!label ? "btn-square" : ""} ${className}`}
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {label && <span>{copied ? copiedLabel : label}</span>}
    </button>
  );
};

export default CopyButton;
