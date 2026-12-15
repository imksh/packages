import express from "express";
import {
  protect,
  requireTenant,
  authorize,
} from "../middleware/auth.middleware.js";
import {
  createTenant,
  getMyTenants,
  getCurrentTenant,
  updateTenant,
  getTenantSettings,
  updateTenantSettings,
  inviteMember,
  removeMember,
  updateMemberRole,
} from "../controllers/tenant.controller.js";
const router = express.Router();

// All tenant routes require authentication
router.use(protect);

// ── Platform-level (no tenant context required) ────────────────────────────────
router.post("/", createTenant);
router.get("/my-tenants", getMyTenants);

// ── Tenant-scoped routes (x-tenant-id header required) ───────────────────────
router.use(requireTenant);
router.get("/current", getCurrentTenant);
router.put("/current", authorize("OWNER", "ADMIN"), updateTenant);
router.get("/settings", authorize("OWNER", "ADMIN"), getTenantSettings);
router.put("/settings", authorize("OWNER", "ADMIN"), updateTenantSettings);
router.post("/members", authorize("OWNER", "ADMIN"), inviteMember);
router.delete("/members/:userId", authorize("OWNER", "ADMIN"), removeMember);
router.patch(
  "/members/:userId/role",
  authorize("OWNER", "ADMIN"),
  updateMemberRole,
);
export default router;
