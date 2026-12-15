import webpush from "web-push";
import logger from "./logger.js";

const generateVapidKeys = () => {
  const vapidKeys = webpush.generateVAPIDKeys();
  logger.info("Generated VAPID Keys:");
  logger.info(`VAPID_PUBLIC_KEY=${vapidKeys.publicKey}`);
  logger.info(`VAPID_PRIVATE_KEY=${vapidKeys.privateKey}`);
  return vapidKeys;
};

// Execute directly when run as a CLI script
if (process.argv[1]?.includes("generateVapidKeys")) {
  generateVapidKeys();
}

export default generateVapidKeys;
