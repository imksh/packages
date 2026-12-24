"use client";

import React, { useEffect, useRef, useState } from "react";
import { FormField } from "../ui/FormField";

export interface OTPInputProps {
  length?: number;
  value?: string;
  onTextChange?: (value: string) => void;
  onChange?: (value: string) => void;
  onFilled?: (value: string) => void;
  label?: React.ReactNode;
  error?: React.ReactNode;
  hint?: React.ReactNode;
  disabled?: boolean;
  autoFocus?: boolean;
  mask?: boolean;
  className?: string;
}

/**
 * Segmented OTP / PIN input supporting keyboard navigation, paste-fill,
 * and both controlled and uncontrolled usage (matching mobile `OTPInput`).
 */
export const OTPInput: React.FC<OTPInputProps> = ({
  length = 4,
  value,
  onTextChange,
  onChange,
  onFilled,
  label,
  error,
  hint,
  disabled = false,
  autoFocus = false,
  mask = false,
  className = "",
}) => {
  const isControlled = value !== undefined;
  const [internalVal, setInternalVal] = useState("");
  const currentVal = (isControlled ? value : internalVal) ?? "";
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (autoFocus && !disabled) {
      inputRefs.current[0]?.focus();
    }
  }, [autoFocus, disabled]);

  const emitValue = (next: string) => {
    const cleaned = next.replace(/\D/g, "").slice(0, length);
    if (!isControlled) {
      setInternalVal(cleaned);
    }
    onTextChange?.(cleaned);
    onChange?.(cleaned);
    if (cleaned.length === length) {
      onFilled?.(cleaned);
    }
  };

  const digits = Array.from({ length }, (_, idx) => currentVal[idx] || "");

  const handleDigitChange = (idx: number, raw: string) => {
    if (disabled) return;
    const onlyDigits = raw.replace(/\D/g, "");

    if (!onlyDigits) {
      const nextDigits = [...digits];
      nextDigits[idx] = "";
      emitValue(nextDigits.join(""));
      return;
    }

    // Handle multi-char input / paste into a single box
    if (onlyDigits.length > 1) {
      const nextDigits = [...digits];
      for (let i = 0; i < onlyDigits.length && idx + i < length; i += 1) {
        nextDigits[idx + i] = onlyDigits[i];
      }
      const joined = nextDigits.join("");
      emitValue(joined);
      const focusIdx = Math.min(idx + onlyDigits.length, length - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const nextDigits = [...digits];
    nextDigits[idx] = onlyDigits;
    emitValue(nextDigits.join(""));

    if (idx < length - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (
    idx: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace") {
      if (!digits[idx] && idx > 0) {
        e.preventDefault();
        const nextDigits = [...digits];
        nextDigits[idx - 1] = "";
        emitValue(nextDigits.join(""));
        inputRefs.current[idx - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && idx > 0) {
      e.preventDefault();
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === "ArrowRight" && idx < length - 1) {
      e.preventDefault();
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    e.preventDefault();
    emitValue(pasted);
    const focusIdx = Math.min(pasted.length, length - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const boxes = (
    <div className="flex items-center gap-2 sm:gap-3">
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type={mask ? "password" : "text"}
          inputMode="numeric"
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          maxLength={length}
          value={digit}
          disabled={disabled}
          aria-label={`Digit ${idx + 1} of ${length}`}
          onChange={(e) => handleDigitChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className={`input input-bordered w-12 h-13 sm:w-14 sm:h-14 text-center text-xl font-bold rounded-xl bg-base-100 transition-all focus:outline-none focus:ring-2 ${
            error
              ? "border-error focus:border-error focus:ring-error/25"
              : "border-base-content/20 focus:border-primary focus:ring-primary/20"
          }`}
        />
      ))}
    </div>
  );

  if (label || error || hint) {
    return (
      <FormField label={label} error={error} hint={hint} className={className}>
        {boxes}
      </FormField>
    );
  }

  return <div className={className}>{boxes}</div>;
};

export default OTPInput;
