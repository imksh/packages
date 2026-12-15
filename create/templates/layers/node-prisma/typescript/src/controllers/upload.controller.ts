import { Request, Response } from "express";
import {
  uploadSingleToCloud,
  type CloudStorageProvider,
} from "../utils/cloudUpload.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { SuccessResponse } from "../utils/SuccessResponse.js";
import { ApiError } from "../utils/ApiError.js";

export const uploadFile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new ApiError(400, "No file uploaded");
  }

  const provider =
    req.body?.provider === "cloudinary" || req.body?.provider === "uploadthing"
      ? (req.body.provider as CloudStorageProvider)
      : undefined;

  const result = await uploadSingleToCloud(req.file, {
    folder: req.body?.folder || "general_uploads",
    provider,
    tenantId: req.tenantId,
  });

  SuccessResponse(res, 200, "File uploaded successfully", result);
});
