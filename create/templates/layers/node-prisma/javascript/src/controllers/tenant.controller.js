import { basePrisma, prisma } from "../config/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { SuccessResponse } from "../utils/SuccessResponse.js";
import { ApiError } from "../utils/ApiError.js";
import { runUnscoped } from "../utils/tenant.context.js";
import { encryptSecret } from "../utils/encryption.util.js";
import { normalizeAndValidateUploadThingToken } from "../utils/cloudUpload.js";

// ─── Create Tenant ────────────────────────────────────────────────────────────

export const createTenant = asyncHandler(async (req, res) => {
  const { name, slug, subdomain, domain, logoUrl } = req.body;
  const userId = req.user.id;
  if (!name || !slug || !subdomain) {
    throw new ApiError(400, "name, slug and subdomain are required");
  }

  // Run unscoped — Tenant is a global model but TenantMembership is tenant-scoped
  // so we bypass the extension for the membership create as well.
  const tenant = await runUnscoped(
    {
      reason: "createTenant",
      userId,
    },
    async () => {
      const existing = await prisma.tenant.findFirst({
        where: {
          OR: [
            {
              slug,
            },
            {
              subdomain,
            },
          ],
        },
      });
      if (existing) {
        throw new ApiError(
          409,
          "A tenant with this slug or subdomain already exists",
        );
      }
      const newTenant = await prisma.tenant.create({
        data: {
          name,
          slug,
          subdomain,
          domain,
          logoUrl,
        },
      });

      // Add creator as OWNER
      await prisma.tenantMembership.create({
        data: {
          tenantId: newTenant.id,
          userId,
          role: "OWNER",
          status: "ACCEPTED",
        },
      });
      return newTenant;
    },
  );
  SuccessResponse(res, 201, "Tenant created", tenant);
});

// ─── My Tenants ───────────────────────────────────────────────────────────────

export const getMyTenants = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const memberships = await runUnscoped(
    {
      reason: "getMyTenants",
      userId,
    },
    () =>
      prisma.tenantMembership.findMany({
        where: {
          userId,
          status: "ACCEPTED",
        },
        include: {
          tenant: {
            include: {
              attachments: {
                where: {
                  deletedAt: null,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
  );
  const tenants = memberships.map((m) => ({
    ...m.tenant,
    role: m.role,
    membershipId: m.id,
  }));
  SuccessResponse(res, 200, "Tenants retrieved", tenants);
});

// ─── Current Tenant ───────────────────────────────────────────────────────────

export const getCurrentTenant = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;
  const tenant = await runUnscoped(
    {
      reason: "getCurrentTenant",
      userId: req.user.id,
    },
    () =>
      prisma.tenant.findUnique({
        where: {
          id: tenantId,
        },
        include: {
          _count: {
            select: {
              members: true,
            },
          },
        },
      }),
  );
  if (!tenant) throw new ApiError(404, "Tenant not found");
  SuccessResponse(res, 200, "Tenant retrieved", tenant);
});

// ─── Update Tenant ────────────────────────────────────────────────────────────

export const updateTenant = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;
  const { name, slug, domain, logoUrl } = req.body;
  const tenant = await runUnscoped(
    {
      reason: "updateTenant",
      userId: req.user.id,
    },
    () =>
      prisma.tenant.update({
        where: {
          id: tenantId,
        },
        data: {
          ...(name !== undefined && {
            name,
          }),
          ...(slug !== undefined && {
            slug,
          }),
          ...(domain !== undefined && {
            domain,
          }),
          ...(logoUrl !== undefined && {
            logoUrl,
          }),
        },
      }),
  );
  SuccessResponse(res, 200, "Tenant updated", tenant);
});

// ─── Invite / add Member ──────────────────────────────────────────────────────

export const inviteMember = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;
  const { userId, role = "USER" } = req.body;
  if (!userId) throw new ApiError(400, "userId is required");
  const membership = await runUnscoped(
    {
      reason: "inviteMember",
      userId: req.user.id,
    },
    async () => {
      const user = await prisma.user.findUnique({
        where: {
          id: userId,
        },
      });
      if (!user) throw new ApiError(404, "User not found");
      const existing = await prisma.tenantMembership.findUnique({
        where: {
          userId_tenantId: {
            userId,
            tenantId,
          },
        },
      });
      if (existing) throw new ApiError(409, "User is already a member");
      return prisma.tenantMembership.create({
        data: {
          tenantId,
          userId,
          role,
          status: "ACCEPTED",
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });
    },
  );
  SuccessResponse(res, 201, "Member added", membership);
});

// ─── Remove Member ────────────────────────────────────────────────────────────

export const removeMember = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;
  const { userId } = req.params;
  await runUnscoped(
    {
      reason: "removeMember",
      userId: req.user.id,
    },
    async () => {
      const membership = await prisma.tenantMembership.findUnique({
        where: {
          userId_tenantId: {
            userId,
            tenantId,
          },
        },
      });
      if (!membership) throw new ApiError(404, "Membership not found");
      if (membership.role === "OWNER") {
        throw new ApiError(403, "Cannot remove the tenant owner");
      }
      await prisma.tenantMembership.delete({
        where: {
          userId_tenantId: {
            userId,
            tenantId,
          },
        },
      });
    },
  );
  SuccessResponse(res, 200, "Member removed");
});

// ─── Update Member Role ───────────────────────────────────────────────────────

export const updateMemberRole = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;
  const { userId } = req.params;
  const { role } = req.body;
  if (!role) throw new ApiError(400, "role is required");
  const membership = await runUnscoped(
    {
      reason: "updateMemberRole",
      userId: req.user.id,
    },
    async () => {
      const existing = await prisma.tenantMembership.findUnique({
        where: {
          userId_tenantId: {
            userId,
            tenantId,
          },
        },
      });
      if (!existing) throw new ApiError(404, "Membership not found");
      if (existing.role === "OWNER") {
        throw new ApiError(403, "Cannot change the owner's role");
      }
      return prisma.tenantMembership.update({
        where: {
          userId_tenantId: {
            userId,
            tenantId,
          },
        },
        data: {
          role,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });
    },
  );
  SuccessResponse(res, 200, "Member role updated", membership);
});

// ─── Tenant Storage Settings ──────────────────────────────────────────────────

export const getTenantSettings = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;
  const settings = await basePrisma.tenantSettings.findUnique({
    where: {
      tenantId,
    },
    select: {
      id: true,
      tenantId: true,
      storageProvider: true,
      uploadThingTokenEncrypted: true,
      updatedAt: true,
    },
  });
  SuccessResponse(res, 200, "Tenant settings retrieved", {
    storageProvider: settings?.storageProvider || "UPLOADTHING",
    hasUploadThingToken: Boolean(settings?.uploadThingTokenEncrypted),
    updatedAt: settings?.updatedAt || null,
  });
});
export const updateTenantSettings = asyncHandler(async (req, res) => {
  const tenantId = req.tenantId;
  const { storageProvider, uploadThingToken } = req.body;
  const updateData = {};
  if (storageProvider === "UPLOADTHING" || storageProvider === "CLOUDINARY") {
    updateData.storageProvider = storageProvider;
  }
  if (uploadThingToken === null || uploadThingToken === "") {
    updateData.uploadThingTokenEncrypted = null;
  } else if (typeof uploadThingToken === "string" && uploadThingToken.trim()) {
    const normalized = normalizeAndValidateUploadThingToken(uploadThingToken);
    updateData.uploadThingTokenEncrypted = encryptSecret(normalized);
  }
  const updated = await basePrisma.tenantSettings.upsert({
    where: {
      tenantId,
    },
    create: {
      tenantId,
      storageProvider: updateData.storageProvider || "UPLOADTHING",
      uploadThingTokenEncrypted: updateData.uploadThingTokenEncrypted ?? null,
    },
    update: updateData,
    select: {
      storageProvider: true,
      uploadThingTokenEncrypted: true,
      updatedAt: true,
    },
  });
  SuccessResponse(res, 200, "Tenant settings updated", {
    storageProvider: updated.storageProvider,
    hasUploadThingToken: Boolean(updated.uploadThingTokenEncrypted),
    updatedAt: updated.updatedAt,
  });
});
