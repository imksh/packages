"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { notifyRouteNavigationStart } from "../components/common/NavigationProgress";

function signalIfDifferentRoute(href: string) {
  if (typeof window === "undefined") return;
  try {
    const dest = new URL(href, window.location.origin);
    const destKey = `${dest.pathname}${dest.search}`;
    const curKey = `${window.location.pathname}${window.location.search}`;
    if (dest.origin === window.location.origin && destKey !== curKey) {
      notifyRouteNavigationStart(dest.pathname, destKey);
    }
  } catch {
    const targetPath = href.split("?")[0];
    notifyRouteNavigationStart(targetPath, href);
  }
}

/**
 * Drop-in wrapper around Next.js `useRouter` that signals NavigationProgress
 * and optimistic sidebar/skeleton state on programmatic `push` / `replace`.
 */
export function useProgressRouter() {
  const router = useRouter();

  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) => {
        signalIfDifferentRoute(href);
        return router.push(href, options);
      },
      replace: (
        href: string,
        options?: Parameters<typeof router.replace>[1],
      ) => {
        signalIfDifferentRoute(href);
        return router.replace(href, options);
      },
    }),
    [router],
  );
}
