import type { Request, Response, NextFunction } from "express";
import type { JwtPayload } from "jsonwebtoken";
import type { Attachment } from "@prisma/client";

import { prisma } from "../config/prisma.js";
import { verifyToken } from "../utils/jwt.js";
import logger from "../utils/logger.js";
import { ApiError } from "../utils/ApiError.js";
import { runUnscoped, runWithTenant } from "../utils/tenant.context.js";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AuthenticatedUser {
  id: string;
  _id?: string;
  email: string;
  name: string;
  phone: string | null;
  role: string;
  globalRole: string;
  isVerified: boolean;
  avatarId: string | null;
  avatar?: Attachment | null;
  tenantId?: string;
  membershipId?: string;
  createdAt: Date;
  updatedAt: Date;
  [key: string]: unknown;
}

// ─── protect ──────────────────────────────────────────────────────────────────

/**
 * Authenticate the request via JWT (cookie or Bearer header).
 *
 * If `x-tenant-id` is present:
 *  - Loads the tenant and verifies the user has an ACCEPTED membership.
 *  - APP_ADMINs bypass membership checks but still have the tenant loaded.
 *  - Sets `req.tenantId` and activates an AsyncLocalStorage TENANT context.
 *
 * If `x-tenant-id` is absent:
 *  - Allows access to platform-level routes (e.g. /auth/me, /my-tenants).
 *  - `req.user.role` reflects the user's global role only.
 */
export const protect = async (
  req: Request,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  res: Response,
  next: NextFunction,
) => {
  let token: string | undefined;

  if (req.cookies?.token) {
    token = req.cookies.token;
  } else if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return next(new ApiError(401, "Not authorized, no token provided"));
  }

  try {
    const decoded = verifyToken(token) as (JwtPayload & { id: string }) | null;
    if (!decoded) {
      return next(new ApiError(401, "Not authorized, invalid token"));
    }

    // Load user (unscoped — User is a global model)
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: { avatar: true },
    });

    if (!user) {
      return next(new ApiError(401, "Not authorized, user not found"));
    }

    const isAppAdmin = user.globalRole === "APP_ADMIN";
    const requestedTenantId = req.headers["x-tenant-id"] as string | undefined;

    if (requestedTenantId) {
      // Resolve tenant and membership inside an UNSCOPED block so the global
      // Prisma extension does not reject these cross-tenant reads.
      return runUnscoped(
        { reason: "auth:protect — resolve tenant membership", userId: user.id },
        async () => {
          const tenant = await prisma.tenant.findUnique({
            where: { id: requestedTenantId },
          });

          if (!tenant || !tenant.isActive || tenant.deletedAt) {
            return next(
              new ApiError(404, "Tenant not found or is no longer active"),
            );
          }

          let tenantRole = isAppAdmin ? "APP_ADMIN" : null;
          let membershipId: string | undefined;

          if (!isAppAdmin) {
            const membership = await prisma.tenantMembership.findUnique({
              where: {
                userId_tenantId: { userId: user.id, tenantId: tenant.id },
              },
            });

            if (!membership || membership.status !== "ACCEPTED") {
              return next(
                new ApiError(403, "You are not a member of this tenant"),
              );
            }

            tenantRole = membership.role;
            membershipId = membership.id;
          }

          const { password: _pw, ...safeUser } = user as typeof user & {
            password: string;
          };

          req.user = {
            ...safeUser,
            role: tenantRole ?? user.role,
            tenantId: tenant.id,
            membershipId,
          };
          req.tenantId = tenant.id;

          return runWithTenant(tenant.id, () => next());
        },
      );
    }

    // No tenant header — platform-level access only
    const { password: _pw, ...safeUser } = user as typeof user & {
      password: string;
    };
    req.user = { ...safeUser };
    return next();
  } catch (error: unknown) {
    logger.error("Auth middleware error", error);
    return next(new ApiError(401, "Not authorized, token verification failed"));
  }
};

// ─── requireTenant ────────────────────────────────────────────────────────────

/**
 * Enforce that the request is operating within a resolved tenant context.
 * Must be used AFTER `protect`.
 */
export const requireTenant = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  if (!req.tenantId) {
    return next(
      new ApiError(400, "A tenant context is required (x-tenant-id header)"),
    );
  }
  return next();
};

// ─── authorize ────────────────────────────────────────────────────────────────

/**
 * Role-based access control factory.
 * APP_ADMINs always pass. Otherwise the user's current role must be in `roles`.
 *
 * @example
 *   router.delete("/members/:id", protect, requireTenant, authorize("OWNER", "ADMIN"), removeMember);
 */
export const authorize = (...roles: string[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const userRole = req.user?.role;
    if (userRole === "APP_ADMIN" || (userRole && roles.includes(userRole))) {
      return next();
    }
    return next(
      new ApiError(
        403,
        `Access denied. Required roles: ${roles.join(", ")}`,
      ),
    );
  };
};

// ─── requireAppAdmin ──────────────────────────────────────────────────────────

/**
 * Restrict a route to platform-level APP_ADMINs only.
 */
export const requireAppAdmin = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  if (req.user?.globalRole !== "APP_ADMIN") {
    return next(
      new ApiError(403, "Access denied. Platform admin privileges required"),
    );
  }
  return next();
};
