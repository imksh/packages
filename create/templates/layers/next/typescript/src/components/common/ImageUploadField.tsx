"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  Eye,
  ImagePlus,
  Link2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { api } from "../../config/api";
import { useLanguageStore } from "../../store/useLanguageStore";
import { translate } from "../../i18n/translate";
import { toast } from "../../utils/toast";
import {
  getUploadErrorMessage,
  prepareCompressedAttachmentFormData,
  resolveUploadMimeType,
  unwrapUploadAttachmentResponse,
} from "../../utils/uploadHelper";
import { Input } from "../ui/Input";
import Modal from "../modals/Modal";

export interface ImageUploadFieldProps {
  label?: string;
  helperText?: string;
  imageUrl: string;
  onChangeImage: (url: string, attachmentId: string | null) => void;
  folder: string;
  tag: string;
  accept?: string;
  maxSizeMb?: number;
  allowUrlInput?: boolean;
  disabled?: boolean;
  previewHeightClass?: string;
  shape?: "rect" | "circle";
  initials?: string;
  successMessage?: string;
  errorMessage?: string;
}

const DEFAULT_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

export const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  label,
  helperText,
  imageUrl,
  onChangeImage,
  folder,
  tag,
  accept = DEFAULT_ACCEPT,
  maxSizeMb = 5,
  allowUrlInput = true,
  disabled = false,
  previewHeightClass = "h-40",
  shape = "rect",
  initials,
  successMessage,
  errorMessage,
}) => {
  const language = useLanguageStore((s) => s.language);
  void language;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const localPreviewUrlRef = useRef<string | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");
  const [previewModalOpen, setPreviewModalOpen] = useState(false);

  // Abort active upload & revoke preview URL strictly on component unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (localPreviewUrlRef.current) {
        URL.revokeObjectURL(localPreviewUrlRef.current);
        localPreviewUrlRef.current = null;
      }
    };
  }, []);

  const updateLocalPreview = (nextUrl: string | null) => {
    if (localPreviewUrlRef.current && localPreviewUrlRef.current !== nextUrl) {
      URL.revokeObjectURL(localPreviewUrlRef.current);
    }
    localPreviewUrlRef.current = nextUrl;
    setLocalPreviewUrl(nextUrl);
  };

  const displayedUrl = localPreviewUrl || imageUrl;

  const validateFile = (file: File): string | null => {
    const resolvedMime = resolveUploadMimeType(file.name, file.type);
    const hasImageExt = /\.(png|jpe?g|webp|gif|svg|avif|heic|heif|bmp)$/i.test(
      file.name || "",
    );
    if (!resolvedMime.startsWith("image/") && !hasImageExt) {
      return "Please select a valid image file (PNG, JPG, WebP, or GIF).";
    }
    const rawLimitMb = Math.max(25, maxSizeMb);
    const maxRawBytes = rawLimitMb * 1024 * 1024;
    if (file.size > maxRawBytes) {
      return `Image size exceeds ${rawLimitMb} MB limit (${(
        file.size /
        (1024 * 1024)
      ).toFixed(1)} MB selected).`;
    }
    return null;
  };

  const uploadFile = async (file: File) => {
    if (disabled || isUploading) return;

    const validationError = validateFile(file);
    if (validationError) {
      setInlineError(validationError);
      toast.error(
        translate("common.validationError", "Validation Error"),
        validationError,
      );
      return;
    }

    setInlineError(null);
    setUploadProgress(0);
    setIsUploading(true);

    const nextObjectUrl = URL.createObjectURL(file);
    updateLocalPreview(nextObjectUrl);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const maxDim = shape === "circle" ? 1024 : 1600;
      const { formData, file: preparedFile } =
        await prepareCompressedAttachmentFormData({
          file,
          folder,
          tag,
          compression: {
            maxWidth: maxDim,
            maxHeight: maxDim,
            maxSizeBytes: shape === "circle" ? 400 * 1024 : 600 * 1024,
          },
        });
      if (preparedFile.size > maxSizeMb * 1024 * 1024) {
        const sizeErr = `Compressed image still exceeds ${maxSizeMb} MB limit (${(
          preparedFile.size /
          (1024 * 1024)
        ).toFixed(1)} MB).`;
        setInlineError(sizeErr);
        toast.error(
          translate("common.validationError", "Validation Error"),
          sizeErr,
        );
        updateLocalPreview(null);
        return;
      }
      const res = await api.post<unknown>("/upload", formData, {
        transformRequest: (data, headers) => {
          if (headers && typeof headers.delete === "function") {
            headers.delete("Content-Type");
          }
          return data;
        },
        timeout: 90000,
        signal: controller.signal,
        onUploadProgress: (evt) => {
          if (evt.total && evt.total > 0) {
            setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        },
      });

      const parsed = unwrapUploadAttachmentResponse(res.data, {
        name: preparedFile.name,
        mimeType: preparedFile.type,
        size: preparedFile.size,
      });

      const raw = res.data as
        | {
            data?: { url?: string; attachmentId?: string; id?: string };
            url?: string;
            attachmentId?: string;
            id?: string;
          }
        | undefined;
      const payload =
        raw && typeof raw === "object" && "data" in raw && raw.data
          ? raw.data
          : raw;

      const uploadedUrl = parsed?.url || payload?.url || "";
      const attachmentId =
        parsed?.id || payload?.attachmentId || payload?.id || null;

      if (!uploadedUrl) {
        throw new Error("Server did not return an uploaded image URL");
      }

      onChangeImage(uploadedUrl, attachmentId);
      updateLocalPreview(null);
      toast.success(
        translate("common.success", "Success"),
        successMessage ||
          translate(
            "web.upload.imageUploaded",
            "Image uploaded successfully",
          ),
      );
    } catch (err: unknown) {
      const axiosErr = err as { name?: string; code?: string };
      const isCancelled =
        axiosErr?.name === "CanceledError" || axiosErr?.code === "ERR_CANCELED";

      updateLocalPreview(null);

      if (!isCancelled) {
        const msg = getUploadErrorMessage(
          err,
          errorMessage ||
            translate(
              "web.upload.uploadFailed",
              "Failed to upload image",
            ),
        );
        setInlineError(msg);
        toast.error(translate("common.error", "Error"), msg);
      }
    } finally {
      abortControllerRef.current = null;
      setIsUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleCancelUpload = (e: React.MouseEvent) => {
    e.stopPropagation();
    abortControllerRef.current?.abort();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void uploadFile(file);
  };

  const extractDroppedFile = (
    dataTransfer: DataTransfer | null,
  ): File | null => {
    if (!dataTransfer) return null;
    if (dataTransfer.files && dataTransfer.files.length > 0) {
      return dataTransfer.files[0];
    }
    if (dataTransfer.items && dataTransfer.items.length > 0) {
      for (let i = 0; i < dataTransfer.items.length; i += 1) {
        const item = dataTransfer.items[i];
        if (item.kind === "file") {
          const f = item.getAsFile();
          if (f) return f;
        }
      }
    }
    return null;
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled || isUploading) return;
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled || isUploading) return;
    if (!isDragging) setIsDragging(true);
    if (e.dataTransfer) {
      const allowed = e.dataTransfer.effectAllowed;
      if (
        allowed === "all" ||
        allowed === "copy" ||
        allowed === "copyMove" ||
        allowed === "copyLink" ||
        allowed === "uninitialized"
      ) {
        e.dataTransfer.dropEffect = "copy";
      }
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const related = e.relatedTarget as Node | null;
    if (related && e.currentTarget.contains(related)) {
      return;
    }
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled || isUploading) return;

    const file = extractDroppedFile(e.dataTransfer);
    if (file) {
      void uploadFile(file);
      return;
    }

    // Fallback when dragging an image URL from another browser tab/page
    const droppedUrl =
      e.dataTransfer?.getData("text/uri-list") ||
      e.dataTransfer?.getData("text/plain") ||
      "";
    const cleanUrl = droppedUrl.split("\n")[0]?.trim();
    if (
      cleanUrl &&
      (cleanUrl.startsWith("http://") || cleanUrl.startsWith("https://"))
    ) {
      setInlineError(null);
      onChangeImage(cleanUrl, null);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    if (disabled) return;
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (item.kind === "file" && item.type.startsWith("image/")) {
        const pastedFile = item.getAsFile();
        if (pastedFile) {
          e.preventDefault();
          void uploadFile(pastedFile);
          break;
        }
      }
    }
  };

  const handleApplyUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        setInlineError("URL must start with http:// or https://");
        return;
      }
      setInlineError(null);
      onChangeImage(trimmed, null);
      setUrlDraft("");
      setShowUrlInput(false);
    } catch {
      setInlineError("Please enter a valid image URL");
    }
  };

  return (
    <div className="space-y-2" onPaste={handlePaste}>
      {(label || allowUrlInput) && (
        <div className="flex items-center justify-between gap-2">
          {label ? (
            <label className="text-xs font-semibold text-base-content/75">
              {label}
            </label>
          ) : (
            <span />
          )}

          {allowUrlInput && !disabled && (
            <button
              type="button"
              onClick={() => {
                setUrlDraft(imageUrl || "");
                setShowUrlInput((prev) => !prev);
              }}
              className="btn btn-xs btn-outline border-base-300 gap-1"
            >
              <Link2 className="w-3 h-3" />
              {showUrlInput
                ? translate("web.upload.hideUrl", "Hide URL")
                : translate("web.upload.enterUrl", "Paste URL")}
            </button>
          )}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        disabled={disabled || isUploading}
        onChange={handleInputChange}
        className="hidden"
      />

      {showUrlInput && (
        <div className="flex gap-2">
          <Input
            wrapperClassName="flex-1"
            size="sm"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleApplyUrl();
              }
            }}
            placeholder={translate(
              "web.upload.imageUrlPlaceholder",
              "https://images.unsplash.com/...",
            )}
          />
          <button
            type="button"
            onClick={handleApplyUrl}
            className="btn btn-sm btn-primary btn-soft"
          >
            {translate("common.apply", "Apply")}
          </button>
        </div>
      )}

      {/* Dropzone / Preview */}
      {shape === "circle" ? (
        <div
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className="flex flex-col items-center gap-2.5 py-1"
        >
          <div className="relative">
            <div
              role="button"
              tabIndex={disabled ? -1 : 0}
              aria-disabled={disabled}
              onClick={() => {
                if (!disabled && !isUploading) fileInputRef.current?.click();
              }}
              onKeyDown={(e) => {
                if (
                  !disabled &&
                  !isUploading &&
                  (e.key === "Enter" || e.key === " ")
                ) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`relative w-24 h-24 rounded-full overflow-hidden border-2 flex items-center justify-center transition-all group ${
                disabled
                  ? "opacity-50 cursor-not-allowed border-base-300 bg-base-200"
                  : isDragging
                    ? "border-primary bg-primary/15 ring-4 ring-primary/20 cursor-copy"
                    : displayedUrl
                      ? "border-primary/50 bg-base-200 cursor-pointer"
                      : "border-dashed border-primary/50 bg-primary/10 hover:bg-primary/15 cursor-pointer"
              }`}
            >
              {displayedUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={displayedUrl}
                    alt="Profile preview"
                    className="w-full h-full object-cover"
                  />
                  {!isUploading && !isDragging && !disabled && (
                    <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Camera className="w-5 h-5 text-white" />
                    </div>
                  )}
                </>
              ) : initials ? (
                <span className="text-xl font-extrabold text-primary select-none">
                  {initials}
                </span>
              ) : (
                <ImagePlus className="w-6 h-6 text-primary" />
              )}

              {isUploading && (
                <div className="absolute inset-0 bg-base-100/85 flex flex-col items-center justify-center gap-1">
                  <span className="loading loading-spinner loading-sm text-primary" />
                  {uploadProgress > 0 && (
                    <span className="text-[10px] font-bold text-primary">
                      {uploadProgress}%
                    </span>
                  )}
                </div>
              )}
            </div>

            {!disabled && !isUploading && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-primary text-primary-content border-2 border-base-100 shadow flex items-center justify-center hover:scale-105 transition-transform"
                aria-label="Upload photo"
                title="Upload photo"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {displayedUrl && !isUploading && !disabled && (
              <>
                <button
                  type="button"
                  onClick={() => setPreviewModalOpen(true)}
                  className="btn btn-xs btn-outline border-base-300 gap-1"
                >
                  <Eye className="w-3 h-3" />
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInlineError(null);
                    onChangeImage("", null);
                  }}
                  className="btn btn-xs btn-outline border-error/40 text-error hover:bg-error hover:text-error-content gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  {translate("common.remove", "Remove")}
                </button>
              </>
            )}
            {isUploading && (
              <button
                type="button"
                onClick={handleCancelUpload}
                className="btn btn-xs btn-error btn-soft gap-1"
              >
                <X className="w-3 h-3" />
                {translate("common.cancel", "Cancel")}
              </button>
            )}
          </div>

          {!displayedUrl && !isUploading && (
            <p className="text-[11px] text-base-content/55 text-center">
              {helperText ||
                translate(
                  "web.upload.tapToChangePhoto",
                  "Click or drop photo to upload",
                )}
            </p>
          )}
        </div>
      ) : (
        <div
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className="relative"
        >
          {displayedUrl ? (
            <div
              className={`relative rounded-xl overflow-hidden border transition-all bg-base-200 ${previewHeightClass} group ${
                isDragging
                  ? "border-primary ring-2 ring-primary/30"
                  : "border-base-content/15"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={displayedUrl}
                alt="Uploaded preview"
                className="w-full h-full object-cover"
              />

              {/* Drag-over replacement overlay */}
              {isDragging && !isUploading && (
                <div className="pointer-events-none absolute inset-0 bg-primary/80 text-primary-content flex flex-col items-center justify-center gap-1.5 backdrop-blur-xs">
                  <Upload className="w-6 h-6" />
                  <span className="text-xs font-bold">
                    Drop image to replace
                  </span>
                </div>
              )}

              {/* Uploading Progress Overlay */}
              {isUploading && (
                <div className="absolute inset-0 bg-base-100/85 backdrop-blur-xs flex flex-col items-center justify-center gap-2.5 px-6">
                  <div className="w-full max-w-xs space-y-1.5 text-center">
                    <div className="text-xs font-bold text-base-content">
                      {translate("common.uploading", "Uploading...")}{" "}
                      {uploadProgress > 0 ? `${uploadProgress}%` : ""}
                    </div>
                    <progress
                      className="progress progress-primary h-2 w-full"
                      value={uploadProgress}
                      max={100}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCancelUpload}
                    className="btn btn-xs btn-error btn-soft gap-1"
                  >
                    <X className="w-3 h-3" />
                    {translate("common.cancel", "Cancel")}
                  </button>
                </div>
              )}

              {/* Hover Action Controls */}
              {!isUploading && !isDragging && !disabled && (
                <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewModalOpen(true)}
                    className="btn btn-square btn-sm btn-outline bg-base-100/95 border-base-300"
                    aria-label="Preview image"
                    title="Preview image"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="btn btn-sm btn-primary btn-soft bg-base-100/95"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {translate("common.change", "Change")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInlineError(null);
                      onChangeImage("", null);
                    }}
                    className="btn btn-square btn-sm btn-error btn-soft bg-base-100/95"
                    aria-label={translate("common.remove", "Remove")}
                    title={translate("common.remove", "Remove")}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div
              role="button"
              tabIndex={disabled ? -1 : 0}
              aria-disabled={disabled}
              onClick={() => {
                if (!disabled && !isUploading) fileInputRef.current?.click();
              }}
              onKeyDown={(e) => {
                if (
                  !disabled &&
                  !isUploading &&
                  (e.key === "Enter" || e.key === " ")
                ) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`w-full rounded-xl border-2 border-dashed transition-colors flex flex-col items-center justify-center gap-1.5 p-4 text-center ${previewHeightClass} ${
                disabled
                  ? "opacity-50 cursor-not-allowed border-base-content/15 bg-base-200/30"
                  : isDragging
                    ? "border-primary bg-primary/10 cursor-copy"
                    : "border-base-content/20 hover:border-primary/60 bg-base-200/40 hover:bg-primary/5 cursor-pointer"
              }`}
            >
              {isUploading ? (
                <span className="pointer-events-none loading loading-spinner loading-sm text-primary" />
              ) : (
                <div
                  className={`pointer-events-none w-10 h-10 rounded-xl flex items-center justify-center ${
                    isDragging
                      ? "bg-primary text-primary-content"
                      : "bg-primary/10 text-primary"
                  }`}
                >
                  <ImagePlus className="w-5 h-5" />
                </div>
              )}
              <div className="pointer-events-none text-xs font-semibold text-base-content/85">
                {isUploading
                  ? translate("common.uploading", "Uploading...")
                  : isDragging
                    ? "Drop image file here"
                    : translate(
                        "web.upload.uploadCoverImage",
                        "Drag & drop, paste, or click to upload",
                      )}
              </div>
              <p className="pointer-events-none text-[11px] text-base-content/55">
                {helperText || `PNG, JPG, WebP, GIF up to ${maxSizeMb} MB`}
              </p>
            </div>
          )}
        </div>
      )}

      {inlineError && (
        <div className="flex items-center gap-1.5 text-xs text-error font-medium">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{inlineError}</span>
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      <Modal
        open={previewModalOpen && Boolean(displayedUrl)}
        onClose={() => setPreviewModalOpen(false)}
        title={label || "Image Preview"}
        size="3xl"
        bodyClass="p-3 sm:p-4 flex items-center justify-center bg-base-200/60"
      >
        {displayedUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={displayedUrl}
            alt="Full preview"
            className="max-h-[70vh] w-auto rounded-xl object-contain"
          />
        )}
      </Modal>
    </div>
  );
};
