"use client";

import React, { useRef } from "react";
/**
 * Touch and pointer gesture wrapper tailored for small-screen mobile web.
 * Supports tap, double-tap, long-press, pan tracking, and directional swipes
 * while preserving native vertical scrolling by default (`touchAction="pan-y"`).
 */
export const GestureWrapper = ({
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
  const startRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const longPressFiredRef = useRef(false);
  const lastTapRef = useRef(0);
  const singleTapTimerRef = useRef(null);
  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };
  const buildDetail = (clientX, clientY) => {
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
  const handlePointerDown = (e) => {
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
  const handlePointerMove = (e) => {
    const start = startRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    const detail = buildDetail(e.clientX, e.clientY);
    if (Math.hypot(detail.deltaX, detail.deltaY) > 10) {
      clearLongPress();
    }
    onPanUpdate?.(detail);
  };
  const handlePointerUp = (e) => {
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
      style={{
        touchAction,
      }}
      className={className}
    >
      {children}
    </div>
  );
};
export default GestureWrapper;
