"use client";

import React from "react";
import { Check } from "lucide-react";

export interface StepperItem {
  id?: string;
  label: string;
  description?: string;
}

export interface StepperProps {
  steps: Array<string | StepperItem>;
  currentStep: number;
  onStepClick?: (stepIndex: number) => void;
  allowFutureClick?: boolean;
  size?: "sm" | "md";
  variant?: "inline" | "centered";
  className?: string;
  ariaLabel?: string;
}

function normalizeStep(
  step: string | StepperItem,
  index: number,
): StepperItem & { key: string } {
  if (typeof step === "string") {
    return { key: `${index}-${step}`, label: step };
  }
  return {
    ...step,
    key: step.id ?? `${index}-${step.label}`,
  };
}

/**
 * Reusable horizontal multi-step progress indicator supporting completed,
 * active, and upcoming states with optional click-to-navigate support.
 */
export const Stepper: React.FC<StepperProps> = ({
  steps,
  currentStep,
  onStepClick,
  allowFutureClick = false,
  size = "sm",
  variant = "inline",
  className = "",
  ariaLabel = "Progress steps",
}) => {
  if (!steps.length) return null;

  const normalized = steps.map(normalizeStep);
  const circleDim = size === "md" ? "w-8 h-8 text-xs" : "w-6 h-6 text-[11px]";
  const iconDim = size === "md" ? "w-4 h-4" : "w-3.5 h-3.5";

  if (variant === "centered") {
    return (
      <nav aria-label={ariaLabel} className={`w-full ${className}`}>
        <div className="flex items-start w-full">
          {normalized.map((step, idx) => {
            const isDone = idx < currentStep;
            const isCurrent = idx === currentStep;
            const canClick = Boolean(
              onStepClick && (allowFutureClick || idx <= currentStep),
            );

            const circleClass = isDone
              ? "bg-success text-success-content shadow-xs"
              : isCurrent
                ? "bg-primary text-primary-content ring-4 ring-primary/15 shadow-xs"
                : "bg-base-200 text-base-content/55 border border-base-300";

            return (
              <div
                key={step.key}
                className="flex-1 flex flex-col items-center min-w-0"
              >
                <div className="w-full flex items-center">
                  <div
                    className={`flex-1 h-0.5 rounded-full transition-colors ${
                      idx === 0
                        ? "bg-transparent"
                        : idx <= currentStep
                          ? "bg-primary"
                          : "bg-base-300"
                    }`}
                  />
                  <button
                    type="button"
                    disabled={!canClick}
                    aria-current={isCurrent ? "step" : undefined}
                    onClick={() => {
                      if (canClick) onStepClick?.(idx);
                    }}
                    className={`${circleDim} rounded-full font-bold flex items-center justify-center shrink-0 transition-all ${circleClass} ${
                      canClick
                        ? "cursor-pointer hover:opacity-90"
                        : "cursor-default"
                    }`}
                  >
                    {isDone ? <Check className={iconDim} /> : idx + 1}
                  </button>
                  <div
                    className={`flex-1 h-0.5 rounded-full transition-colors ${
                      idx === normalized.length - 1
                        ? "bg-transparent"
                        : isDone
                          ? "bg-primary"
                          : "bg-base-300"
                    }`}
                  />
                </div>
                <span
                  className={`mt-1.5 text-center text-xs px-1 truncate max-w-full ${
                    isCurrent
                      ? "font-bold text-primary"
                      : isDone
                        ? "font-semibold text-base-content"
                        : "font-medium text-base-content/55"
                  }`}
                >
                  {step.label}
                </span>
                {step.description && (
                  <span className="text-[11px] text-base-content/50 text-center truncate max-w-full px-1">
                    {step.description}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </nav>
    );
  }

  return (
    <nav
      aria-label={ariaLabel}
      className={`flex items-center justify-between gap-2 pb-3 border-b border-base-300/70 ${className}`}
    >
      {normalized.map((step, idx) => {
        const isDone = idx < currentStep;
        const isCurrent = idx === currentStep;
        const canClick = Boolean(
          onStepClick && (allowFutureClick || idx <= currentStep),
        );

        const circleClass = isDone
          ? "bg-primary text-primary-content shadow-xs"
          : isCurrent
            ? "bg-primary text-primary-content ring-4 ring-primary/15 shadow-xs"
            : "bg-base-200 text-base-content/55 border border-base-300";

        return (
          <React.Fragment key={step.key}>
            <button
              type="button"
              disabled={!canClick}
              aria-current={isCurrent ? "step" : undefined}
              onClick={() => {
                if (canClick) onStepClick?.(idx);
              }}
              className={`flex flex-col items-center justify-center gap-1.5 sm:gap-2 min-w-0 text-left transition-colors ${
                canClick ? "cursor-pointer hover:opacity-90" : "cursor-default"
              }`}
            >
              <span
                className={`${circleDim} rounded-full font-bold flex items-center justify-center shrink-0 transition-all ${circleClass}`}
              >
                {isDone ? <Check className={iconDim} /> : idx + 1}
              </span>
              <span className="min-w-0 flex flex-col">
                <span
                  className={`text-xs truncate ${
                    isCurrent
                      ? "font-bold text-primary"
                      : isDone
                        ? "font-semibold text-base-content"
                        : "font-medium text-base-content/55"
                  }`}
                >
                  {step.label}
                </span>
                {step.description && (
                  <span className="text-[10px] text-base-content/50 truncate">
                    {step.description}
                  </span>
                )}
              </span>
            </button>
            {idx < normalized.length - 1 && (
              <div
                className={`flex-1 h-0.5 min-w-2 rounded-full transition-colors ${
                  idx < currentStep ? "bg-primary" : "bg-base-300"
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};

export default Stepper;
