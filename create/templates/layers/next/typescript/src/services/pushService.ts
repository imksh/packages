import { api } from "../config/api";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export const isWebPushSupported = () => {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
};

export const registerServiceWorker =
  async (): Promise<ServiceWorkerRegistration | null> => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return null;
    }

    try {
      const existing = await navigator.serviceWorker.getRegistration("/");
      if (existing) return existing;

      // Register dedicated push-sw.js so push works reliably in both dev & prod
      return await navigator.serviceWorker.register("/push-sw.js", {
        scope: "/",
      });
    } catch {
      return null;
    }
  };

export const getVapidPublicKey = async (): Promise<string> => {
  const envKey = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "").trim();
  if (envKey) return envKey;

  const { data } = await api.get<{ data?: { publicKey?: string } }>(
    "/push/vapid-key",
  );
  return data?.data?.publicKey || "";
};

export const pushService = {
  getExistingSubscription: async (): Promise<PushSubscription | null> => {
    if (!isWebPushSupported()) return null;
    const reg = await registerServiceWorker();
    if (!reg) return null;
    return reg.pushManager.getSubscription();
  },

  subscribeToWebPush: async (): Promise<PushSubscription> => {
    if (!isWebPushSupported()) {
      throw new Error("Push notifications are not supported in this browser.");
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      throw new Error("Notification permission was denied.");
    }

    const reg = await registerServiceWorker();
    if (!reg) {
      throw new Error("Service worker registration failed.");
    }

    await navigator.serviceWorker.ready;

    let subscription = await reg.pushManager.getSubscription();
    if (!subscription) {
      const vapidPublicKey = await getVapidPublicKey();
      if (!vapidPublicKey) {
        throw new Error(
          "VAPID public key is not configured on the client or server.",
        );
      }
      subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });
    }

    await api.post("/push/subscribe", subscription.toJSON());
    return subscription;
  },

  unsubscribeFromWebPush: async (): Promise<void> => {
    const subscription = await pushService.getExistingSubscription();
    if (!subscription) return;

    const endpoint = subscription.endpoint;
    await subscription.unsubscribe();
    await api.post("/push/unsubscribe", { endpoint });
  },

  sendTestPush: async (payload?: {
    title?: string;
    body?: string;
    url?: string;
  }) => {
    return api.post("/push/test", payload || {});
  },
};
