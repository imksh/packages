import type { Request, Response, NextFunction } from "express";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/ApiError.js";
import { runUnscoped, runWithTenant } from "../utils/tenant.context.js";

// ─── Platform routes that never require a tenant context ──────────────────────

const PLATFORM_ROUTE_PREFIXES = [
  "/api/auth",
  "/api/tenants/my-tenants",
  "/api/push",
];

const isPlatformRoute = (path: string) =>
  PLATFORM_ROUTE_PREFIXES.some((prefix) => path.startsWith(prefix));

// ─── tenantMiddleware ─────────────────────────────────────────────────────────

/**
 * Resolves a tenant from either:
 *  1. `x-tenant-id` request header (UUID)
 *  2. Subdomain of the host (e.g. `acme.example.com` → slug `acme`)
 *
 * Sets `req.tenantId` and activates an AsyncLocalStorage TENANT context.
 * Platform-level routes are skipped automatically.
 *
 * NOTE: This middleware is an **alternative** to the tenant resolution built
 * into `protect`. Use it on routes that need tenant context but no auth
 * (e.g. public storefront APIs), or as a standalone resolver before `protect`.
 */
export const tenantMiddleware = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  if (isPlatformRoute(req.path)) {
    return next();
  }

  const headerTenantId = req.headers["x-tenant-id"] as string | undefined;

  // Extract subdomain from hostname (e.g. "acme.example.com" → "acme")
  const hostname = req.hostname || "";
  const subdomainParts = hostname.split(".");
  const subdomain =
    subdomainParts.length > 2 ? subdomainParts[0] : undefined;

  if (!headerTenantId && !subdomain) {
    // No tenant identifier — let other middleware decide if tenant is required
    return next();
  }

  try {
    return runUnscoped(
      { reason: "tenantMiddleware — resolve tenant by header/subdomain" },
      async () => {
        let tenant = null;

        if (headerTenantId) {
          tenant = await prisma.tenant.findUnique({
            where: { id: headerTenantId },
          });
        } else if (subdomain) {
          tenant = await prisma.tenant.findUnique({
            where: { subdomain },
          });
        }

        if (!tenant || !tenant.isActive || tenant.deletedAt) {
          return next(
            new ApiError(404, "Tenant not found or is no longer active"),
          );
        }

        req.tenantId = tenant.id;

        return runWithTenant(tenant.id, () => next());
      },
    );
  } catch (error: unknown) {
    return next(error);
  }
};

