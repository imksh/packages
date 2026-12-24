"use client";

import { useEffect, useRef } from "react";
import { useUiStore } from "../store/useUiStore";

interface StackEntry {
  id: string;
  onClose: () => void;
  closedByPopstate: boolean;
}

const modalStack: StackEntry[] = [];
let ignorePopstateCount = 0;
let orphanedHistoryId: string | null = null;
let listenerAttached = false;
let idCounter = 0;

function handlePopState() {
  if (ignorePopstateCount > 0) {
    ignorePopstateCount -= 1;
    return;
  }

  const top = modalStack.pop();
  if (!top) return;

  top.closedByPopstate = true;
  top.onClose();
}

function ensureListener() {
  if (listenerAttached || typeof window === "undefined") return;
  window.addEventListener("popstate", handlePopState);
  listenerAttached = true;
}

/**
 * Integrates a modal/drawer with browser and mobile back navigation.
 * When open, pushes a history state so pressing Back closes the topmost modal
 * instead of navigating away from the current page.
 */
export function useModalBackHandler(
  open: boolean,
  onClose: () => void,
  enabled = true,
) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || !enabled || typeof window === "undefined") return;

    ensureListener();

    let id: string;
    if (
      orphanedHistoryId &&
      window.history.state?.__appModalId === orphanedHistoryId
    ) {
      // Reuse the history entry from an immediate React StrictMode remount
      id = orphanedHistoryId;
      orphanedHistoryId = null;
    } else {
      id = `modal-${++idCounter}`;
      window.history.pushState(
        { ...(window.history.state || {}), __appModalId: id },
        "",
      );
    }

    const entry: StackEntry = {
      id,
      onClose: () => onCloseRef.current?.(),
      closedByPopstate: false,
    };

    modalStack.push(entry);

    return () => {
      const idx = modalStack.findIndex((item) => item.id === id);
      if (idx !== -1) {
        modalStack.splice(idx, 1);
      }

      if (!entry.closedByPopstate) {
        orphanedHistoryId = id;
        window.setTimeout(() => {
          if (
            orphanedHistoryId === id &&
            window.history.state?.__appModalId === id
          ) {
            orphanedHistoryId = null;
            // Do not fire history.back() if a route transition is in progress
            if (!useUiStore.getState().isNavigating) {
              ignorePopstateCount += 1;
              window.history.back();
            }
          }
        }, 0);
      }
    };
  }, [open, enabled]);
}
