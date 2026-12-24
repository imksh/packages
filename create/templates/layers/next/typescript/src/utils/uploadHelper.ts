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

export interface ImageCompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  maxSizeBytes?: number;
  quality?: number;
}

const NON_COMPRESSIBLE_TYPES = new Set([
  "image/gif",
  "image/svg+xml",
  "image/webp",
]);

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export const compressImageFile = async (
  file: File,
  options: ImageCompressionOptions = {},
): Promise<File> => {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return file;
  }

  const mime = resolveUploadMimeType(file.name, file.type);
  if (!mime.startsWith("image/") || NON_COMPRESSIBLE_TYPES.has(mime)) {
    return file;
  }

  const maxWidth = options.maxWidth ?? 1600;
  const maxHeight = options.maxHeight ?? 1600;
  const maxSizeBytes = options.maxSizeBytes ?? 600 * 1024;
  let quality = options.quality ?? 0.85;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
    const targetWidth = Math.max(1, Math.round(img.width * scale));
    const targetHeight = Math.max(1, Math.round(img.height * scale));

    if (scale === 1 && file.size <= maxSizeBytes) {
      return file;
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const outputMime = mime === "image/png" ? "image/webp" : "image/jpeg";
    let blob = await canvasToBlob(canvas, outputMime, quality);

    while (blob && blob.size > maxSizeBytes && quality > 0.45) {
      quality = Math.max(0.4, quality - 0.12);
      blob = await canvasToBlob(canvas, outputMime, quality);
    }

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const ext = outputMime === "image/webp" ? "webp" : "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
    return new File([blob], `${baseName}.${ext}`, {
      type: outputMime,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
};

export const prepareCompressedAttachmentFormData = async ({
  file,
  folder,
  tag,
  provider,
  compression,
}: {
  file: File;
  folder: string;
  tag?: string;
  provider?: "uploadthing" | "cloudinary";
  compression?: ImageCompressionOptions;
}): Promise<{ formData: FormData; file: File }> => {
  const preparedFile = compression
    ? await compressImageFile(file, compression)
    : file;
  const formData = buildAttachmentFormData({
    file: preparedFile,
    folder,
    tag,
    provider,
  });
  return { formData, file: preparedFile };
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
