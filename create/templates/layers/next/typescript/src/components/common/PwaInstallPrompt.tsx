"use client";
import { useEffect, useState } from "react";
import usePwaInstall from "../../hooks/usePwaInstall";
import appConfig from "../../config/appConfig";

const DISMISS_KEY = "pwa_install_dismissed_at";
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const wasDismissedRecently = () => {
  const raw = localStorage.getItem(DISMISS_KEY);
  if (!raw) return false;
  const dismissedAt = Number(raw);
  if (!Number.isFinite(dismissedAt)) return false;
  return Date.now() - dismissedAt < DISMISS_TTL_MS;
};

const PwaInstallPrompt = () => {
  const { canInstall, isInstalled, promptInstall } = usePwaInstall();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    if (!canInstall || wasDismissedRecently() || isInstalled) {
      setVisible(false);
      return undefined;
    }

    setVisible(true);
    return undefined;
  }, [canInstall, isInstalled]);

  const handleInstall = async () => {
    const result = await promptInstall();
    if (result?.outcome === "accepted") {
      setVisible(false);
      return;
    }
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setVisible(false);
  };

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 w-[min(92vw,360px)] rounded-2xl border border-base-300 bg-base-100 p-4 shadow-xl">
      <p className="text-sm font-medium text-base-content">
        Install {appConfig.app.name} for faster access and offline support.
      </p>
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={handleInstall}
          className="btn btn-primary btn-sm rounded-xl"
        >
          Install App
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          className="btn btn-ghost btn-sm rounded-xl border border-base-300"
        >
          Not now
        </button>
      </div>
    </div>
  );
};

export default PwaInstallPrompt;
