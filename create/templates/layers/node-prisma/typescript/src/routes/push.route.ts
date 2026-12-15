import express from "express";
import {
  getVapidPublicKey,
  subscribe,
  unsubscribe,
  sendTestPush,
} from "../controllers/push.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/vapid-key", getVapidPublicKey);
router.post("/subscribe", protect, subscribe);
router.post("/unsubscribe", unsubscribe);
router.post("/test", protect, sendTestPush);

export default router;
