"use client";
import { ReactNode, useEffect, useRef } from "react";
import SidebarHeader from "../ui/SidebarHeader";
import Sidebar from "../ui/Sidebar";
import { useUiStore } from "../../store/useUiStore";
import PageSkeleton from "../skeletons/common/PageSkeleton";

interface SidebarLayoutProps {
  children: ReactNode;
}

const SidebarLayout = ({ children }: SidebarLayoutProps) => {
  const { headerTitle, headerActions, isNavigating, showNavigationLoader } =
    useUiStore();
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (isNavigating && mainRef.current) {
      mainRef.current.scrollTo({ top: 0 });
    }
  }, [isNavigating]);

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar />

      <div className="flex flex-1 flex-col overflow-hidden">
        <SidebarHeader title={headerTitle} actions={headerActions} />

        <main
          ref={mainRef}
          className="relative flex-1 h-full overflow-y-auto"
          data-lenis-prevent
        >
          {showNavigationLoader ? (
            <div
              className="p-4 md:p-6 animate-in fade-in duration-150"
              aria-busy="true"
              aria-label="Loading page"
            >
              <PageSkeleton />
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
};

export default SidebarLayout;
