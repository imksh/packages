import express from "express";
import {
  signup,
  login,
  getMe,
  logout,
  updateMe,
  genSignupOtp,
  genOtp,
  verifyOtp,
  resetPassword,
  changePassword,
  savePushToken,
  googleLogin,
} from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { upload } from "../middleware/multer.js";
import { apiLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

router.use(apiLimiter);

router.post("/send-signup-otp", genSignupOtp);
router.post("/signup", signup);
router.post("/login", login);
router.post("/google", googleLogin);
router.post("/logout", logout);
router.post("/forgot-password-otp", genOtp);
router.post("/verify-otp", verifyOtp);
router.post("/reset-password", protect, resetPassword);
router.post("/change-password", protect, changePassword);
router.get("/me", protect, getMe);
router.put("/me", protect, upload.single("avatar"), updateMe);
router.post("/push-token", protect, savePushToken);

export default router;
