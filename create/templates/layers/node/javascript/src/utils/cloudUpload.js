import { UTApi, UTFile } from "uploadthing/server";
import cloudinary from "../config/cloudinary.js";
import logger from "./logger.js";

// Backwards-compatible type aliases

export function normalizeAndValidateUploadThingToken(raw) {
  let token = raw.trim();
  token = token.replace(/^(?:export\s+)?UPLOADTHING_TOKEN\s*=\s*/i, "").trim();
  if (
    (token.startsWith("'") && token.endsWith("'")) ||
    (token.startsWith('"') && token.endsWith('"')) ||
    (token.startsWith("`") && token.endsWith("`"))
  ) {
    token = token.slice(1, -1).trim();
  }
  try {
    const decoded = Buffer.from(token, "base64").toString("utf8");
    const parsed = JSON.parse(decoded);
    if (
      typeof parsed?.apiKey !== "string" ||
      !parsed.apiKey ||
      typeof parsed?.appId !== "string" ||
      !parsed.appId ||
      !Array.isArray(parsed?.regions)
    ) {
      throw new Error("Missing required token fields");
    }
  } catch {
    throw new Error(
      "Invalid UploadThing token. Please paste the base64 UPLOADTHING_TOKEN from your UploadThing dashboard.",
    );
  }
  return token;
}
function resolveUploadThingToken() {
  const envToken = process.env.UPLOADTHING_TOKEN;
  return envToken ? normalizeAndValidateUploadThingToken(envToken) : undefined;
}
export const uploadToCloudinary = async (file, options = {}) => {
  if (!file?.buffer) {
    throw new Error("Invalid file.");
  }
  const { provider: _provider, ...cloudinaryOpts } = options;
  const dataURI = `data:${file.mimetype || "application/octet-stream"};base64,${file.buffer.toString("base64")}`;
  const isImage = file.mimetype?.startsWith("image/");
  const resourceType =
    cloudinaryOpts.resourceType || (isImage ? "image" : "auto");
  const result = await cloudinary.uploader.upload(dataURI, {
    folder: cloudinaryOpts.folder || "uploads",
    resource_type: resourceType,
    ...cloudinaryOpts,
  });
  return {
    url: result.secure_url,
    key: result.public_id,
    provider: "CLOUDINARY",
  };
};
export const deleteFromCloudinary = async (key) => {
  try {
    return await cloudinary.uploader.destroy(key);
  } catch (error) {
    logger.error("Cloudinary Delete Error", error);
    throw new Error("Failed to delete file.");
  }
};
export const uploadSingleToCloudinary = uploadToCloudinary;
export const uploadMultipleToCloudinary = async (files = [], options = {}) => {
  try {
    return await Promise.all(
      files.map((file) => uploadToCloudinary(file, options)),
    );
  } catch (error) {
    logger.error("Cloudinary Upload Error", error);
    throw new Error("Failed to upload files.");
  }
};
export const uploadToUploadThing = async (file, options = {}) => {
  if (!file?.buffer) {
    throw new Error("Invalid file.");
  }
  const token = resolveUploadThingToken();
  if (!token) {
    return uploadToCloudinary(file, options);
  }
  const utapi = new UTApi({
    token,
  });
  const filename = file.originalname || `upload_${Date.now()}`;
  const utFile = new UTFile([new Uint8Array(file.buffer)], filename, {
    type: file.mimetype || "application/octet-stream",
  });
  const response = await utapi.uploadFiles(utFile);
  if (response.error || !response.data) {
    throw new Error(response.error?.message || "UploadThing upload failed.");
  }
  return {
    url: response.data.ufsUrl || response.data.url,
    key: `ut:${response.data.key}`,
    provider: "UPLOADTHING",
  };
};
export const deleteFromUploadThing = async (key) => {
  const rawKey = key.startsWith("ut:") ? key.slice(3) : key;
  const token = resolveUploadThingToken();
  if (!token) {
    logger.warn(
      `Skipping UploadThing delete for key ${rawKey}: no UploadThing token configured.`,
    );
    return null;
  }
  const utapi = new UTApi({
    token,
  });
  return utapi.deleteFiles(rawKey);
};
export const uploadToCloud = async (file, options = {}) => {
  const provider = options.provider || "uploadthing";
  try {
    if (provider === "cloudinary") {
      return await uploadToCloudinary(file, options);
    }
    return await uploadToUploadThing(file, options);
  } catch (error) {
    logger.error("Cloud Upload Error", error);
    if (error instanceof Error && error.message) {
      throw error;
    }
    throw new Error("Failed to upload file to cloud.");
  }
};
export const uploadSingleToCloud = uploadToCloud;
export const uploadMultipleToCloud = async (files = [], options = {}) => {
  try {
    return await Promise.all(files.map((file) => uploadToCloud(file, options)));
  } catch (error) {
    logger.error("Cloud Upload Error", error);
    throw new Error("Failed to upload files to cloud.");
  }
};
export const deleteFromCloud = async (key, options = {}) => {
  const normalizedProvider = options.provider?.toLowerCase();
  const isUploadThing =
    normalizedProvider === "uploadthing" ||
    (normalizedProvider !== "cloudinary" && key.startsWith("ut:"));
  try {
    if (isUploadThing) {
      return await deleteFromUploadThing(key);
    }
    return await deleteFromCloudinary(key);
  } catch (error) {
    logger.error("Cloud Delete Error", error);
    throw new Error("Failed to delete file from cloud.");
  }
};
