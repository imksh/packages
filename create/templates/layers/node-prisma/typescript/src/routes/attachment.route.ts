import express from "express";
import { upload } from "../middleware/multer.js";
import { protect, requireTenant } from "../middleware/auth.middleware.js";
import { uploadLimiter } from "../middleware/rateLimiter.js";
import {
  uploadAttachment,
  listAttachments,
  getAttachment,
  deleteAttachment,
  setUserAvatar,
} from "../controllers/attachment.controller.js";

const router = express.Router();

// All attachment routes require authentication
router.use(protect);

// User avatar — no tenant required (user-level resource)
router.post("/avatar", uploadLimiter, upload.single("file"), setUserAvatar);

// Tenant-scoped attachment routes
router.use(requireTenant);
router.post("/", uploadLimiter, upload.single("file"), uploadAttachment);
router.get("/", listAttachments);
router.get("/:id", getAttachment);
router.delete("/:id", deleteAttachment);

export default router;

