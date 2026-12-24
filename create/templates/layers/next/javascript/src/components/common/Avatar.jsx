"use client";

import React, { useState } from "react";
import { getInitials } from "../../utils/getInitials";
const SIZE_CLASSES = {
  xs: "w-6 h-6 text-[10px]",
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base",
  xl: "w-16 h-16 text-xl",
};
const STATUS_DOT_CLASSES = {
  online: "bg-success",
  offline: "bg-base-content/35",
  busy: "bg-error",
  away: "bg-warning",
};

/**
 * User avatar with automatic initials fallback, image error fallback,
 * shape presets, and optional status indicator.
 */
export const Avatar = ({
  src,
  url,
  name = "",
  initials,
  alt,
  size = "md",
  shape = "circle",
  status,
  className = "",
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedSrc = src ?? url;
  const resolvedInitials = (initials || getInitials(name) || "?")
    .slice(0, 2)
    .toUpperCase();
  const radiusClass = shape === "circle" ? "rounded-full" : "rounded-xl";
  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className={`${SIZE_CLASSES[size]} ${radiusClass} bg-primary/15 text-primary border border-base-300 font-bold flex items-center justify-center overflow-hidden select-none`}
      >
        {resolvedSrc && !imgFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolvedSrc}
            alt={alt || name || "Avatar"}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{resolvedInitials}</span>
        )}
      </div>

      {status && (
        <span
          aria-label={`Status: ${status}`}
          className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-base-100 ${STATUS_DOT_CLASSES[status]}`}
        />
      )}
    </div>
  );
};
/**
 * Stacked avatar group displaying up to `max` avatars with a `+N` overflow badge.
 */
export const AvatarGroup = ({
  items,
  max = 4,
  size = "sm",
  className = "",
}) => {
  const visible = items.slice(0, max);
  const overflow = Math.max(0, items.length - max);
  return (
    <div className={`flex items-center -space-x-2 ${className}`}>
      {visible.map((item, idx) => (
        <Avatar
          key={item.name || item.initials || idx}
          {...item}
          size={size}
          className="ring-2 ring-base-100 rounded-full"
        />
      ))}
      {overflow > 0 && (
        <div
          className={`${SIZE_CLASSES[size]} rounded-full bg-base-200 text-base-content/80 border border-base-300 ring-2 ring-base-100 font-bold flex items-center justify-center select-none`}
        >
          +{overflow}
        </div>
      )}
    </div>
  );
};
export default Avatar;
