import { Request, Response } from "express";
import PushSubscription from "../models/pushSubscription.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { SuccessResponse } from "../utils/SuccessResponse.js";
import { ApiError } from "../utils/ApiError.js";
import { sendPushToUser } from "../utils/pushHelper.js";
import { emitToUser } from "../config/socket.js";

export const getVapidPublicKey = asyncHandler(
  async (_req: Request, res: Response) => {
    SuccessResponse(res, 200, "VAPID public key", {
      publicKey: process.env.VAPID_PUBLIC_KEY || "",
    });
  },
);

export const subscribe = asyncHandler(async (req: Request, res: Response) => {
  const subscription = req.body;
  const userId = String(req.user?._id || req.user?.id || "");

  if (!subscription) {
    throw new ApiError(400, "Invalid subscription payload");
  }

  const isExpo = !!subscription.token;
  const isWeb = !!(subscription.endpoint && subscription.keys);

  if (!isExpo && !isWeb) {
    throw new ApiError(400, "Missing token (EXPO) or endpoint/keys (WEB)");
  }

  if (isExpo) {
    const existingSub = await PushSubscription.findOne({
      expoPushToken: subscription.token,
    });
    if (existingSub) {
      if (userId && String(existingSub.user) !== userId) {
        existingSub.user = userId;
        await existingSub.save();
      }
      return SuccessResponse(res, 200, "Already subscribed.");
    }

    await PushSubscription.create({
      type: "EXPO",
      expoPushToken: subscription.token,
      user: userId || undefined,
    });
  } else {
    const existingSub = await PushSubscription.findOne({
      endpoint: subscription.endpoint,
    });
    if (existingSub) {
      if (userId && String(existingSub.user) !== userId) {
        existingSub.user = userId;
        await existingSub.save();
      }
      return SuccessResponse(res, 200, "Already subscribed.");
    }

    await PushSubscription.create({
      type: "WEB",
      endpoint: subscription.endpoint,
      keys: subscription.keys,
      user: userId || undefined,
    });
  }

  SuccessResponse(res, 201, "Subscription created.");
});

export const unsubscribe = asyncHandler(async (req: Request, res: Response) => {
  const { endpoint } = req.body;
  if (!endpoint) {
    throw new ApiError(400, "Endpoint required");
  }

  await PushSubscription.deleteOne({ endpoint });
  SuccessResponse(res, 200, "Unsubscribed.");
});

export const sendTestPush = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = String(req.user?._id || req.user?.id || "");
    if (!userId) {
      throw new ApiError(401, "Not authorized");
    }

    const title = req.body?.title || "Test Notification";
    const body =
      req.body?.body || "Push notifications & Socket.IO are connected!";
    const url = req.body?.url || "/";

    emitToUser(userId, "notification", {
      id: Date.now().toString(),
      title,
      body,
      url,
      createdAt: new Date().toISOString(),
    });

    await sendPushToUser(userId, title, body, url);

    SuccessResponse(res, 200, "Test notification dispatched");
  },
);
