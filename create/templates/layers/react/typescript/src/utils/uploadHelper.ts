const EXTENSION_MIME_MAP: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  avif: "image/avif",
  heic: "image/heic",
  heif: "image/heif",
  bmp: "image/bmp",
  pdf: "application/pdf",
  mp4: "video/mp4",
  webm: "video/webm",
  mp3: "audio/mpeg",
  wav: "audio/wav",
};

export interface UploadAttachmentMeta {
  id: string | null;
  url: string;
  key?: string;
  provider?: string;
  name?: string;
  mimeType?: string;
  size?: number;
}

export const resolveUploadMimeType = (
  fileName: string,
  mimeType?: string,
): string => {
  if (mimeType && mimeType.trim()) return mimeType;
  const ext = (fileName || "").split(".").pop()?.toLowerCase() || "";
  return EXTENSION_MIME_MAP[ext] || "application/octet-stream";
};

export const buildAttachmentFormData = ({
  file,
  folder,
  tag,
  provider,
}: {
  file: File;
  folder: string;
  tag?: string;
  provider?: "uploadthing" | "cloudinary";
}): FormData => {
  const formData = new FormData();
  formData.append("file", file);
  if (folder) formData.append("folder", folder);
  if (tag) formData.append("tag", tag);
  if (provider) formData.append("provider", provider);
  return formData;
};

export const unwrapUploadAttachmentResponse = (
  data: unknown,
  fallbackMeta?: { name?: string; mimeType?: string; size?: number },
): UploadAttachmentMeta | null => {
  if (!data || typeof data !== "object") return null;

  const raw = data as Record<string, unknown>;
  const payload =
    raw.data && typeof raw.data === "object"
      ? (raw.data as Record<string, unknown>)
      : raw;

  const url = typeof payload.url === "string" ? payload.url : "";
  if (!url) return null;

  const id =
    typeof payload.id === "string"
      ? payload.id
      : typeof payload.attachmentId === "string"
        ? payload.attachmentId
        : null;

  const key =
    typeof payload.key === "string"
      ? payload.key
      : typeof payload.publicId === "string"
        ? payload.publicId
        : undefined;

  return {
    id,
    url,
    key,
    provider:
      typeof payload.provider === "string" ? payload.provider : undefined,
    name:
      typeof payload.name === "string" ? payload.name : fallbackMeta?.name,
    mimeType: fallbackMeta?.mimeType,
    size: fallbackMeta?.size,
  };
};

export const getUploadErrorMessage = (
  err: unknown,
  fallback = "Failed to upload file",
): string => {
  if (!err) return fallback;
  const axiosErr = err as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return axiosErr.response?.data?.message || axiosErr.message || fallback;
};
