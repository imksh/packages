import webpush, { isVapidConfigured } from "../config/webPush.js";
import { Expo, ExpoPushMessage } from "expo-server-sdk";
import logger from "./logger.js";
import PushSubscription, { type IPushSubscription } from "../models/pushSubscription.model.js";

const expo = new Expo();

export interface PushMessagePayload {
  title: string;
  body: string;
  data?: Record<string, unknown>;
  url?: string;
}

export const sendPushToUser = async (
  userId: string,
  title: string,
  body: string,
  url: string = "/",
) => {
  try {
    const subscriptions: IPushSubscription[] = await PushSubscription.find({ user: userId });

    if (subscriptions.length === 0) return;

    const webSubs = subscriptions.filter(s => s.type === "WEB");
    const expoSubs = subscriptions.filter(s => s.type === "EXPO");

    // Web Push
    if (webSubs.length > 0 && isVapidConfigured) {
      const payload = JSON.stringify({ title, body, url });
      await Promise.allSettled(
        webSubs.map(async (sub: IPushSubscription) => {
          if (!sub.endpoint || !sub.keys) return;
          const pushSub = {
            endpoint: sub.endpoint,
            keys: sub.keys as { p256dh: string; auth: string },
          };
          try {
            await webpush.sendNotification(pushSub, payload);
          } catch (err: unknown) {
            const error = err as { statusCode?: number };
            if (error.statusCode === 404 || error.statusCode === 410) {
              await sub.deleteOne();
            } else {
              logger.error("Web Push Error", err);
            }
          }
        })
      );
    }

    // Expo Push
    if (expoSubs.length > 0) {
      const messages: ExpoPushMessage[] = [];
      for (const sub of expoSubs) {
        if (!sub.expoPushToken || !Expo.isExpoPushToken(sub.expoPushToken)) continue;
        messages.push({
          to: sub.expoPushToken,
          sound: "default",
          title,
          body,
          data: { url },
        });
      }

      const chunks = expo.chunkPushNotifications(messages);
      for (const chunk of chunks) {
        try {
          await expo.sendPushNotificationsAsync(chunk);
        } catch (error: unknown) {
          logger.error("Error sending push notification chunk", error);
        }
      }
    }
  } catch (error: unknown) {
    logger.error("Error sending push notification to user", error);
  }
};
