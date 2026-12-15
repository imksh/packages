"use client";

import React, { useEffect } from "react";
import { Bell, Globe, Moon, Send, Sun } from "lucide-react";
import { useUiStore } from "../../../store/useUiStore";
import { useLanguageStore } from "../../../store/useLanguageStore";
import { useNotificationStore } from "../../../store/useNotificationStore";

export default function SettingsPage() {
  const { theme, toggleTheme, setHeaderTitle, setBreadcrumbs } = useUiStore();
  const { language, setLanguage } = useLanguageStore();
  const {
    isSupported,
    permission,
    isSubscribed,
    subscribing,
    syncPushStatus,
    enableWebPush,
    disableWebPush,
    sendTestNotification,
  } = useNotificationStore();

  useEffect(() => {
    setHeaderTitle("Settings");
    setBreadcrumbs([{ label: "Account" }, { label: "Settings" }]);
    void syncPushStatus();
    return () => setBreadcrumbs(null);
  }, [setHeaderTitle, setBreadcrumbs, syncPushStatus]);

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-4">
      {/* Appearance */}
      <div className="bg-base-200 border border-base-300 rounded-2xl p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            {theme === "dark" ? <Moon size={18} /> : <Sun size={18} />}
          </div>
          <div>
            <h2 className="font-bold text-sm">Appearance</h2>
            <p className="text-xs text-base-content/60">
              Current theme: {theme === "dark" ? "Dark" : "Light"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="btn btn-sm btn-outline rounded-xl"
        >
          Switch to {theme === "dark" ? "Light" : "Dark"}
        </button>
      </div>

      {/* Language */}
      <div className="bg-base-200 border border-base-300 rounded-2xl p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Globe size={18} />
          </div>
          <div>
            <h2 className="font-bold text-sm">Language</h2>
            <p className="text-xs text-base-content/60">
              Choose preferred interface language
            </p>
          </div>
        </div>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value as "en" | "hi")}
          className="select select-bordered select-sm rounded-xl"
        >
          <option value="en">English</option>
          <option value="hi">Hindi</option>
        </select>
      </div>

      {/* Web Push Notifications (VAPID + Socket.IO) */}
      <div className="bg-base-200 border border-base-300 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Bell size={18} />
            </div>
            <div>
              <h2 className="font-bold text-sm">Push Notifications</h2>
              <p className="text-xs text-base-content/60">
                {!isSupported
                  ? "Not supported in this browser"
                  : permission === "denied"
                    ? "Permission blocked in browser settings"
                    : isSubscribed
                      ? "Subscribed to Web Push (VAPID)"
                      : "Enable real-time Web Push notifications"}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!isSupported || permission === "denied" || subscribing}
            onClick={() =>
              isSubscribed ? disableWebPush() : enableWebPush()
            }
            className={`btn btn-sm rounded-xl ${
              isSubscribed ? "btn-outline btn-error" : "btn-primary"
            }`}
          >
            {subscribing ? (
              <span className="loading loading-spinner loading-xs" />
            ) : isSubscribed ? (
              "Disable"
            ) : (
              "Enable"
            )}
          </button>
        </div>

        <div className="pt-2 border-t border-base-300 flex justify-end">
          <button
            type="button"
            onClick={() => sendTestNotification()}
            className="btn btn-xs btn-outline gap-1.5 rounded-lg"
          >
            <Send size={13} />
            Send Test Notification
          </button>
        </div>
      </div>
    </div>
  );
}
