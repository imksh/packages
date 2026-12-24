"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUiStore } from "../../store/useUiStore";

const NAV_START_EVENT = "app:nav-start";

/** Signals the top route progress bar when a programmatic router navigation starts. */
export function notifyRouteNavigationStart(
  targetPath?: string,
  targetUrl?: string,
) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<{ targetPath?: string; targetUrl?: string }>(
        NAV_START_EVENT,
        {
          detail: { targetPath, targetUrl },
        },
      ),
    );
  }
}

export const NavigationProgress: React.FC = () => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams?.toString() || "";

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const loaderDelayRef = useRef<number | null>(null);
  const failSafeRef = useRef<number | null>(null);
  const currentRouteRef = useRef(`${pathname}?${searchKey}`);
  const visitedPathsRef = useRef<Set<string>>(
    new Set(pathname ? [pathname] : []),
  );
  const startNavigation = useUiStore((s) => s.startNavigation);
  const setShowNavigationLoader = useUiStore((s) => s.setShowNavigationLoader);
  const finishNavigation = useUiStore((s) => s.finishNavigation);

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (loaderDelayRef.current !== null) {
      window.clearTimeout(loaderDelayRef.current);
      loaderDelayRef.current = null;
    }
    if (failSafeRef.current !== null) {
      window.clearTimeout(failSafeRef.current);
      failSafeRef.current = null;
    }
  }, []);

  const startProgress = useCallback(
    (targetPath?: string, targetUrl?: string) => {
      clearTimers();
      startNavigation(targetPath, targetUrl);
      setShowNavigationLoader(true);
      setVisible(true);
      setProgress(22);

      timerRef.current = window.setInterval(() => {
        setProgress((prev) => (prev >= 88 ? prev : prev + (90 - prev) * 0.14));
      }, 180);
      failSafeRef.current = window.setTimeout(() => {
        clearTimers();
        finishNavigation();
        setVisible(false);
        setProgress(0);
      }, 12000);
    },
    [clearTimers, finishNavigation, setShowNavigationLoader, startNavigation],
  );

  useLayoutEffect(() => {
    if (pathname) {
      visitedPathsRef.current.add(pathname);
    }
    const nextRoute = `${pathname}?${searchKey}`;
    if (currentRouteRef.current !== nextRoute) {
      currentRouteRef.current = nextRoute;
      clearTimers();
      finishNavigation();
      setProgress(100);
      const doneTimer = window.setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 180);
      return () => window.clearTimeout(doneTimer);
    }
  }, [pathname, searchKey, clearTimers, finishNavigation]);

  useEffect(() => {
    const handleNavStart = (event: Event) => {
      const custom = event as CustomEvent<{
        targetPath?: string;
        targetUrl?: string;
      }>;
      startProgress(custom.detail?.targetPath, custom.detail?.targetUrl);
    };

    const handleDocClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.hasAttribute("download")) return;
      if (anchor.target && anchor.target !== "_self") return;

      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href.startsWith("javascript:")
      ) {
        return;
      }

      try {
        const dest = new URL(href, window.location.origin);
        const destKey = `${dest.pathname}${dest.search}`;
        const curKey = `${window.location.pathname}${window.location.search}`;
        if (dest.origin === window.location.origin && destKey !== curKey) {
          startProgress(dest.pathname, destKey);
        }
      } catch {
        // Ignore malformed links
      }
    };

    const handlePopState = () => {
      const nextRoute = `${window.location.pathname}${window.location.search}`;
      const curNormalized = `${pathname}${searchKey ? `?${searchKey}` : ""}`;
      if (nextRoute !== curNormalized) {
        startProgress(window.location.pathname, nextRoute);
      }
    };

    window.addEventListener(NAV_START_EVENT, handleNavStart);
    window.addEventListener("popstate", handlePopState);
    document.addEventListener("click", handleDocClick, true);
    return () => {
      clearTimers();
      window.removeEventListener(NAV_START_EVENT, handleNavStart);
      window.removeEventListener("popstate", handlePopState);
      document.removeEventListener("click", handleDocClick, true);
    };
  }, [startProgress, clearTimers, pathname, searchKey]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 right-0 z-[10060] h-[3px] bg-transparent"
    >
      <div
        className="h-full bg-primary transition-[width] duration-150 ease-out shadow-[0_0_8px_rgba(37,99,235,0.45)]"
        style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
      />
    </div>
  );
};
