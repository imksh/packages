"use client";

import React from "react";

export interface CircularProgressProps {
  /** Progress percentage from 0 to 100 */
  progress?: number;
  size?: number;
  strokeWidth?: number;
  showLabel?: boolean;
  label?: React.ReactNode;
  className?: string;
}

/**
 * SVG circular progress ring (aligned with the React and React Native templates).
 */
export const CircularProgress: React.FC<CircularProgressProps> = ({
  progress = 0,
  size = 80,
  strokeWidth = 7,
  showLabel = true,
  label,
  className = "",
}) => {
  const clamped = Math.min(100, Math.max(0, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      style={{ width: size, height: size }}
      className={`relative inline-flex items-center justify-center ${className}`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-base-300"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="text-primary transition-[stroke-dashoffset] duration-300 ease-out"
        />
      </svg>
      {showLabel && (
        <span className="absolute text-xs font-bold text-base-content tabular-nums">
          {label ?? `${Math.round(clamped)}%`}
        </span>
      )}
    </div>
  );
};

export default CircularProgress;
