"use client";

import React, { useRef } from "react";

export interface PanGestureDetail {
  deltaX: number;
  deltaY: number;
  clientX: number;
  clientY: number;
  velocityX: number;
  velocityY: number;
}

export interface GestureWrapperProps {
  children: React.ReactNode;
  className?: string;
  /** Threshold in px before a swipe is recognized (default: 48) */
  swipeThreshold?: number;
  /** Velocity in px/ms above which quick flicks trigger swipe (default: 0.35) */
  swipeVelocityThreshold?: number;
  /** Long press duration in ms (default: 500) */
  longPressDelayMs?: number;
  /** CSS touch-action behavior; defaults to "pan-y" so vertical page scroll stays native on mobile */
  touchAction?: "auto" | "none" | "pan-x" | "pan-y" | "manipulation";
  onTap?: () => void;
  onDoubleTap?: () => void;
  onLongPress?: () => void;
  onPanStart?: (detail: PanGestureDetail) => void;
  onPanUpdate?: (detail: PanGestureDetail) => void;
  onPanEnd?: (detail: PanGestureDetail) => void;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
}

/**
 * Touch and pointer gesture wrapper tailored for small-screen mobile web.
 * Supports tap, double-tap, long-press, pan tracking, and directional swipes
 * while preserving native vertical scrolling by default (`touchAction="pan-y"`).
 */
export const GestureWrapper: React.FC<GestureWrapperProps> = ({
  children,
  className = "",
  swipeThreshold = 48,
  swipeVelocityThreshold = 0.35,
  longPressDelayMs = 500,
  touchAction = "pan-y",
  onTap,
  onDoubleTap,
  onLongPress,
  onPanStart,
  onPanUpdate,
  onPanEnd,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  onSwipeDown,
}) => {
  const startRef = useRef<{
    x: number;
    y: number;
    time: number;
    pointerId: number;
  } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef(false);
  const lastTapRef = useRef<number>(0);
  const singleTapTimerRef = useRef<number | null>(null);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const buildDetail = (
    clientX: number,
    clientY: number,
  ): PanGestureDetail => {
    const start = startRef.current;
    if (!start) {
      return {
        deltaX: 0,
        deltaY: 0,
        clientX,
        clientY,
        velocityX: 0,
        velocityY: 0,
      };
    }
    const elapsed = Math.max(1, performance.now() - start.time);
    const deltaX = clientX - start.x;
    const deltaY = clientY - start.y;
    return {
      deltaX,
      deltaY,
      clientX,
      clientY,
      velocityX: deltaX / elapsed,
      velocityY: deltaY / elapsed,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;

    startRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
      pointerId: e.pointerId,
    };
    longPressFiredRef.current = false;

    if (onLongPress) {
      clearLongPress();
      longPressTimerRef.current = window.setTimeout(() => {
        longPressFiredRef.current = true;
        onLongPress();
      }, longPressDelayMs);
    }

    onPanStart?.(buildDetail(e.clientX, e.clientY));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = startRef.current;
    if (!start || start.pointerId !== e.pointerId) return;

    const detail = buildDetail(e.clientX, e.clientY);
    if (Math.hypot(detail.deltaX, detail.deltaY) > 10) {
      clearLongPress();
    }
    onPanUpdate?.(detail);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = startRef.current;
    clearLongPress();
    if (!start || start.pointerId !== e.pointerId) return;

    const detail = buildDetail(e.clientX, e.clientY);
    startRef.current = null;
    onPanEnd?.(detail);

    if (longPressFiredRef.current) return;

    const absX = Math.abs(detail.deltaX);
    const absY = Math.abs(detail.deltaY);
    const absVx = Math.abs(detail.velocityX);
    const absVy = Math.abs(detail.velocityY);

    // Check directional swipe
    if (absX > absY) {
      if (absX >= swipeThreshold || absVx >= swipeVelocityThreshold) {
        if (detail.deltaX > 0 && onSwipeRight) {
          onSwipeRight();
          return;
        }
        if (detail.deltaX < 0 && onSwipeLeft) {
          onSwipeLeft();
          return;
        }
      }
    } else if (absY > absX) {
      if (absY >= swipeThreshold || absVy >= swipeVelocityThreshold) {
        if (detail.deltaY > 0 && onSwipeDown) {
          onSwipeDown();
          return;
        }
        if (detail.deltaY < 0 && onSwipeUp) {
          onSwipeUp();
          return;
        }
      }
    }

    // Check tap / double tap when movement was small
    if (absX < 10 && absY < 10 && (onTap || onDoubleTap)) {
      const now = performance.now();
      if (onDoubleTap && now - lastTapRef.current < 280) {
        if (singleTapTimerRef.current !== null) {
          window.clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = null;
        }
        lastTapRef.current = 0;
        onDoubleTap();
      } else {
        lastTapRef.current = now;
        if (onTap && onDoubleTap) {
          singleTapTimerRef.current = window.setTimeout(() => {
            singleTapTimerRef.current = null;
            onTap();
          }, 260);
        } else if (onTap) {
          onTap();
        }
      }
    }
  };

  const handlePointerCancel = () => {
    clearLongPress();
    startRef.current = null;
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      style={{ touchAction }}
      className={className}
    >
      {children}
    </div>
  );
};

export default GestureWrapper;
