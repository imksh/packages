"use client";

import React, { useRef, useState } from "react";
import {
  AlertCircle,
  File as FileIcon,
  Paperclip,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { api } from "../../config/api";
import { toast } from "../../utils/toast";
import {
  buildAttachmentFormData,
  getUploadErrorMessage,
  unwrapUploadAttachmentResponse,
  type UploadAttachmentMeta,
} from "../../utils/uploadHelper";
import { ProgressBar } from "./ProgressBar";

export interface UploadedFileItem {
  id: string | null;
  url: string;
  name: string;
  mimeType?: string;
  size?: number;
}

export interface FileUploadFieldProps {
  label?: React.ReactNode;
  helperText?: string;
  files: UploadedFileItem[];
  onChangeFiles: (files: UploadedFileItem[]) => void;
  folder: string;
  tag?: string;
  accept?: string;
  multiple?: boolean;
  maxSizeMb?: number;
  disabled?: boolean;
  className?: string;
}

function formatFileSize(bytes?: number): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Generalized drag-and-drop file/document uploader supporting PDFs, docs,
 * spreadsheets, and media with progress tracking and cancellation.
 */
export const FileUploadField: React.FC<FileUploadFieldProps> = ({
  label,
  helperText,
  files,
  onChangeFiles,
  folder,
  tag = "attachment",
  accept,
  multiple = true,
  maxSizeMb = 20,
  disabled = false,
  className = "",
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const uploadSingle = async (file: File): Promise<UploadedFileItem | null> => {
    if (file.size > maxSizeMb * 1024 * 1024) {
      throw new Error(`${file.name} exceeds ${maxSizeMb} MB limit.`);
    }

    const controller = new AbortController();
    abortRef.current = controller;

    const formData = buildAttachmentFormData({ file, folder, tag });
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
          setProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      },
    });

    const parsed: UploadAttachmentMeta | null = unwrapUploadAttachmentResponse(
      res.data,
      {
        name: file.name,
        mimeType: file.type,
        size: file.size,
      },
    );

    if (!parsed?.url) {
      throw new Error("Server did not return an uploaded file URL");
    }

    return {
      id: parsed.id,
      url: parsed.url,
      name: parsed.name || file.name,
      mimeType: parsed.mimeType || file.type,
      size: parsed.size ?? file.size,
    };
  };

  const handleFiles = async (selected: FileList | null) => {
    if (!selected || selected.length === 0 || disabled || isUploading) return;
    const list = multiple ? Array.from(selected) : [selected[0]];

    setError(null);
    setIsUploading(true);
    setProgress(0);

    try {
      const uploaded: UploadedFileItem[] = [];
      for (const file of list) {
        const item = await uploadSingle(file);
        if (item) uploaded.push(item);
      }

      if (uploaded.length > 0) {
        onChangeFiles(multiple ? [...files, ...uploaded] : uploaded);
        toast.success("Upload complete");
      }
    } catch (err: unknown) {
      const axiosErr = err as { name?: string; code?: string };
      const cancelled =
        axiosErr?.name === "CanceledError" || axiosErr?.code === "ERR_CANCELED";
      if (!cancelled) {
        const msg = getUploadErrorMessage(err, "Failed to upload file");
        setError(msg);
        toast.error("Error", msg);
      }
    } finally {
      abortRef.current = null;
      setIsUploading(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className={`space-y-2.5 ${className}`}>
      {label && (
        <label className="text-xs font-semibold text-base-content/80 block">
          {label}
        </label>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled || isUploading}
        onChange={(e) => void handleFiles(e.target.files)}
        className="hidden"
      />

      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => {
          if (!disabled && !isUploading) inputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if (!disabled && !isUploading && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !isUploading) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-xl border-2 border-dashed p-4 text-center transition-colors flex flex-col items-center justify-center gap-1.5 ${
          disabled
            ? "opacity-50 cursor-not-allowed border-base-300 bg-base-200/30"
            : isDragging
              ? "border-primary bg-primary/10 cursor-copy"
              : "border-base-content/20 hover:border-primary/60 bg-base-200/40 cursor-pointer"
        }`}
      >
        <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
          {isUploading ? <Upload size={18} className="animate-bounce" /> : <Paperclip size={18} />}
        </div>
        <div className="text-xs font-semibold text-base-content/85">
          {isUploading
            ? "Uploading file..."
            : "Drag & drop or click to attach files"}
        </div>
        <p className="text-[11px] text-base-content/55">
          {helperText || `Up to ${maxSizeMb} MB per file`}
        </p>
      </div>

      {isUploading && (
        <div className="flex items-center gap-3">
          <ProgressBar progress={progress} size="xs" className="flex-1" />
          <button
            type="button"
            onClick={() => abortRef.current?.abort()}
            className="btn btn-xs btn-error btn-soft gap-1"
          >
            <X size={12} />
            Cancel
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-1.5 text-xs font-medium text-error">
          <AlertCircle size={14} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((item, idx) => (
            <li
              key={`${item.url}-${idx}`}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-base-300 bg-base-100"
            >
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 min-w-0 flex-1 hover:text-primary transition-colors"
              >
                <FileIcon size={15} className="text-primary shrink-0" />
                <span className="text-xs font-semibold truncate">
                  {item.name}
                </span>
                {item.size ? (
                  <span className="text-[11px] text-base-content/50 shrink-0">
                    ({formatFileSize(item.size)})
                  </span>
                ) : null}
              </a>

              {!disabled && (
                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  onClick={() =>
                    onChangeFiles(files.filter((_, i) => i !== idx))
                  }
                  className="btn btn-xs btn-ghost btn-square text-error hover:bg-error/10"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default FileUploadField;
