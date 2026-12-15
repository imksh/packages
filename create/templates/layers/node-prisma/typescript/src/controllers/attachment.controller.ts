import type { Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import {
  uploadSingleToCloud,
  deleteFromCloud,
  classifyMimeType,
  type CloudStorageProvider,
} from "../utils/cloudUpload.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { SuccessResponse } from "../utils/SuccessResponse.js";
import { ApiError } from "../utils/ApiError.js";
import { runUnscoped } from "../utils/tenant.context.js";

// ─── Upload & create Attachment record ────────────────────────────────────────

export const uploadAttachment = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.file) {
      throw new ApiError(400, "No file uploaded");
    }

    const reqProvider =
      req.body?.provider === "cloudinary" || req.body?.provider === "uploadthing"
        ? (req.body.provider as CloudStorageProvider)
        : undefined;

    const { url, key, provider } = await uploadSingleToCloud(req.file, {
      folder: req.body?.folder || "attachments",
      provider: reqProvider,
      tenantId: req.tenantId,
    });

    const type = classifyMimeType(req.file.mimetype);

    const attachment = await prisma.attachment.create({
      data: {
        key,
        url,
        name: req.file.originalname ?? req.body?.name,
        type,
        provider,
        // tenantId is auto-injected by Prisma extension when in TENANT context
      },
    });

    SuccessResponse(res, 201, "File uploaded successfully", attachment);
  },
);

// ─── List Attachments (tenant-scoped, paginated) ───────────────────────────────

export const listAttachments = asyncHandler(
  async (req: Request, res: Response) => {
    const page = Math.max(1, parseInt(String(req.query.page || "1")));
    const limit = Math.min(
      100,
      Math.max(1, parseInt(String(req.query.limit || "20"))),
    );
    const skip = (page - 1) * limit;
    const type = req.query.type as string | undefined;

    const where = {
      deletedAt: null,
      ...(type ? { type: type as never } : {}),
    };

    const [attachments, total] = await Promise.all([
      prisma.attachment.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.attachment.count({ where }),
    ]);

    SuccessResponse(res, 200, "Attachments retrieved", {
      attachments,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  },
);

// ─── Get single Attachment ────────────────────────────────────────────────────

export const getAttachment = asyncHandler(
  async (req: Request, res: Response) => {
    const attachment = await prisma.attachment.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!attachment) throw new ApiError(404, "Attachment not found");
    SuccessResponse(res, 200, "Attachment retrieved", attachment);
  },
);

// ─── Soft-delete Attachment ───────────────────────────────────────────────────

export const deleteAttachment = asyncHandler(
  async (req: Request, res: Response) => {
    const attachment = await prisma.attachment.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!attachment) throw new ApiError(404, "Attachment not found");

    if (attachment.key && !attachment.key.startsWith("google:")) {
      await deleteFromCloud(attachment.key, {
        provider: attachment.provider,
        tenantId: req.tenantId,
      });
    }

    await prisma.attachment.update({
      where: { id: attachment.id },
      data: { deletedAt: new Date() },
    });

    SuccessResponse(res, 200, "Attachment deleted");
  },
);

// ─── Set user avatar ──────────────────────────────────────────────────────────

export const setUserAvatar = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.file) throw new ApiError(400, "No file uploaded");

    const userId = req.user!.id;

    const { url, key, provider } = await uploadSingleToCloud(req.file, {
      folder: "avatars",
      tenantId: req.tenantId,
    });

    const type = classifyMimeType(req.file.mimetype);

    const updatedUser = await runUnscoped(
      { reason: "attachment:setUserAvatar", userId },
      async () => {
        const oldUser = await prisma.user.findUnique({
          where: { id: userId },
          include: { avatar: true },
        });

        if (oldUser?.avatar) {
          if (
            oldUser.avatar.key &&
            !oldUser.avatar.key.startsWith("google:")
          ) {
            await deleteFromCloud(oldUser.avatar.key, {
              provider: oldUser.avatar.provider,
              tenantId: req.tenantId,
            }).catch(() => {});
          }
          await prisma.attachment.update({
            where: { id: oldUser.avatar.id },
            data: { deletedAt: new Date() },
          });
        }

        const avatar = await prisma.attachment.create({
          data: { key, url, type, provider, name: "avatar" },
        });

        return prisma.user.update({
          where: { id: userId },
          data: { avatarId: avatar.id },
          include: { avatar: true },
        });
      },
    );

    const { password: _pw, ...safeUser } = updatedUser as typeof updatedUser & {
      password: string;
    };

    SuccessResponse(res, 200, "Avatar updated", safeUser);
  },
);
