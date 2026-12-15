import { create } from "zustand";
import { isWebPushSupported, pushService } from "../services/pushService";
import { getSocket } from "../services/socketService";
import { toast } from "../utils/toast";

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  url?: string;
  read?: boolean;
  createdAt: string;
}

export interface NotificationState {
  notifications: AppNotification[];
  unreadCount: number;
  isSupported: boolean;
  permission: NotificationPermission | "unsupported";
  isSubscribed: boolean;
  subscribing: boolean;
  syncPushStatus: () => Promise<void>;
  enableWebPush: () => Promise<boolean>;
  disableWebPush: () => Promise<boolean>;
  sendTestNotification: () => Promise<boolean>;
  listenForSocketEvents: () => void;
  markAsRead: (id: string) => void;
  clearNotifications: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isSupported: isWebPushSupported(),
  permission:
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported",
  isSubscribed: false,
  subscribing: false,

  syncPushStatus: async () => {
    const supported = isWebPushSupported();
    if (!supported) {
      set({ isSupported: false, permission: "unsupported", isSubscribed: false });
      return;
    }

    try {
      const sub = await pushService.getExistingSubscription();
      set({
        isSupported: true,
        permission: Notification.permission,
        isSubscribed: Boolean(sub),
      });
    } catch {
      set({
        isSupported: true,
        permission: Notification.permission,
        isSubscribed: false,
      });
    }
  },

  enableWebPush: async () => {
    set({ subscribing: true });
    try {
      await pushService.subscribeToWebPush();
      set({
        isSubscribed: true,
        permission:
          typeof window !== "undefined" && "Notification" in window
            ? Notification.permission
            : "granted",
        subscribing: false,
      });
      toast.success("Notifications enabled");
      return true;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to enable notifications";
      toast.error("Push Notification", message);
      set({
        permission:
          typeof window !== "undefined" && "Notification" in window
            ? Notification.permission
            : "unsupported",
        subscribing: false,
      });
      return false;
    }
  },

  disableWebPush: async () => {
    set({ subscribing: true });
    try {
      await pushService.unsubscribeFromWebPush();
      set({ isSubscribed: false, subscribing: false });
      toast.info("Notifications disabled");
      return true;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to disable notifications";
      toast.error("Push Notification", message);
      set({ subscribing: false });
      return false;
    }
  },

  sendTestNotification: async () => {
    try {
      await pushService.sendTestPush();
      return true;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to dispatch test push";
      toast.error("Notification Error", message);
      return false;
    }
  },

  listenForSocketEvents: () => {
    const socket = getSocket();
    if (!socket) return;

    socket.off("notification");
    socket.on("notification", (payload: AppNotification) => {
      const item: AppNotification = {
        id: payload?.id || Date.now().toString(),
        title: payload?.title || "Notification",
        body: payload?.body || "",
        url: payload?.url,
        read: false,
        createdAt: payload?.createdAt || new Date().toISOString(),
      };
      toast.info(item.title, item.body);
      set((state) => ({
        notifications: [item, ...state.notifications],
        unreadCount: state.unreadCount + 1,
      }));
    });
  },

  markAsRead: (id: string) => {
    const updated = get().notifications.map((n) =>
      n.id === id ? { ...n, read: true } : n,
    );
    set({
      notifications: updated,
      unreadCount: updated.filter((n) => !n.read).length,
    });
  },

  clearNotifications: () => set({ notifications: [], unreadCount: 0 }),
}));
