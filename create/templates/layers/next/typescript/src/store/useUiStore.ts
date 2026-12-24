import { create } from "zustand";
import { ReactNode } from "react";
import type { BreadcrumbItem } from "../components/common/Breadcrumbs";

export interface UiState {
  open: boolean;
  collapsed: boolean;
  isMobileMenuOpened: boolean;
  headerTitle: string;
  headerActions: ReactNode;
  breadcrumbs: BreadcrumbItem[] | null;
  setBreadcrumbs: (items: BreadcrumbItem[] | null) => void;
  setHeaderTitle: (title: string) => void;
  setHeaderActions: (actions: ReactNode) => void;
  toggleCollapsed: () => void;
  setMobileMenuOpened: (open: boolean) => void;
  toggleMobileMenuOpened: () => void;
  theme: string;
  setTheme: (theme: string) => void;
  toggleTheme: () => void;
  toggleSidebar: () => void;
  openSidebar: () => void;
  close: () => void;
  modalOpen: boolean;
  setModalOpen: (open: boolean) => void;
  videoFullscreenActive: boolean;
  setVideoFullscreenActive: (active: boolean) => void;
  isNavigating: boolean;
  showNavigationLoader: boolean;
  pendingPath: string | null;
  pendingUrl: string | null;
  startNavigation: (targetPath?: string, targetUrl?: string) => void;
  setShowNavigationLoader: (show: boolean) => void;
  finishNavigation: () => void;
}

export const useUiStore = create<UiState>((set, get) => ({
  open: false,
  collapsed: false,
  isMobileMenuOpened: false,
  headerTitle: "Dashboard",
  headerActions: null,
  breadcrumbs: null,
  setBreadcrumbs: (items) => set({ breadcrumbs: items }),
  setHeaderTitle: (title: string) => set({ headerTitle: title }),
  setHeaderActions: (actions: ReactNode) => set({ headerActions: actions }),
  toggleCollapsed: () => set((state) => ({ collapsed: !state.collapsed })),

  setMobileMenuOpened: (open) => {
    set({ isMobileMenuOpened: open });
  },
  toggleMobileMenuOpened: () => {
    set((state) => ({ isMobileMenuOpened: !state.isMobileMenuOpened }));
  },

  theme:
    typeof window !== "undefined"
      ? localStorage.getItem("theme") || "light"
      : "light",

  setTheme: (theme) => {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", theme);
    }
    if (typeof window !== "undefined") {
      localStorage.setItem("theme", theme);
    }
    set({ theme });
  },

  toggleTheme: () => {
    const nextTheme = get().theme === "light" ? "dark" : "light";
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", nextTheme);
    }
    if (typeof window !== "undefined") {
      localStorage.setItem("theme", nextTheme);
    }
    set({ theme: nextTheme });
  },

  toggleSidebar: () =>
    set((state) => ({
      open: !state.open,
    })),

  openSidebar: () =>
    set({
      open: true,
    }),

  close: () =>
    set({
      open: false,
    }),

  modalOpen: false,
  setModalOpen: (open) => set({ modalOpen: open }),
  videoFullscreenActive: false,
  setVideoFullscreenActive: (active) => set({ videoFullscreenActive: active }),
  isNavigating: false,
  showNavigationLoader: false,
  pendingPath: null,
  pendingUrl: null,
  startNavigation: (targetPath, targetUrl) =>
    set({
      isNavigating: true,
      showNavigationLoader: true,
      pendingPath: targetPath ?? null,
      pendingUrl: targetUrl ?? null,
    }),
  setShowNavigationLoader: (show) => set({ showNavigationLoader: show }),
  finishNavigation: () =>
    set({
      isNavigating: false,
      showNavigationLoader: false,
      pendingPath: null,
      pendingUrl: null,
    }),
}));
