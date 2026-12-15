"use client";

import { useEffect } from "react";
import { useAuthStore } from "../../store/useAuthStore";
import { useUiStore } from "../../store/useUiStore";
import { useNotificationStore } from "../../store/useNotificationStore";
import { registerServiceWorker } from "../../services/pushService";
import PwaInstallPrompt from "./PwaInstallPrompt";

export default function AppProviders() {
  const getMe = useAuthStore((s) => s.getMe);
  const theme = useUiStore((s) => s.theme);
  const syncPushStatus = useNotificationStore((s) => s.syncPushStatus);

  useEffect(() => {
    void getMe();
    void registerServiceWorker().then(() => syncPushStatus());
  }, [getMe, syncPushStatus]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", theme);
    }
  }, [theme]);

  return <PwaInstallPrompt />;
}
