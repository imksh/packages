import webpush from "web-push";
import logger from "../utils/logger.js";

const vapidSubject = process.env.VAPID_SUBJECT || "mailto:noreply@example.com";
const vapidPublicKey = process.env.VAPID_PUBLIC_KEY || "";
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || "";

export const isVapidConfigured = Boolean(vapidPublicKey && vapidPrivateKey);

if (isVapidConfigured) {
  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
} else {
  logger.warn(
    "VAPID keys not configured (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY). Web Push notifications are disabled. Run `npm run generate:vapid` to create keys.",
  );
}

export default webpush;
