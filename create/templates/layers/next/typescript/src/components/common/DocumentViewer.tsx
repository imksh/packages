"use client";

import React, { useMemo, useState } from "react";
import {
  Download,
  ExternalLink,
  FileText,
  Maximize2,
  Minimize2,
  RefreshCw,
} from "lucide-react";
import Modal from "../modals/Modal";
import { Spinner } from "./Spinner";

export type DocumentKind = "pdf" | "image" | "text" | "office" | "unknown";

export interface DocumentViewerProps {
  url: string;
  name?: string;
  mimeType?: string;
  height?: string;
  allowDownload?: boolean;
  allowOpenExternal?: boolean;
  allowFullscreen?: boolean;
  className?: string;
}

const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|svg|avif|bmp)$/i;
const PDF_EXT_RE = /\.pdf(\?|#|$)/i;
const TEXT_EXT_RE = /\.(txt|md|json|csv|log|xml|yaml|yml)$/i;
const OFFICE_EXT_RE = /\.(docx?|xlsx?|pptx?|odt|ods|odp)(\?|#|$)/i;

function detectDocumentKind(url: string, mimeType?: string): DocumentKind {
  const mime = (mimeType || "").toLowerCase();
  if (mime.includes("pdf")) return "pdf";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("text/") || mime.includes("json")) return "text";

  const cleanUrl = url.split("?")[0].split("#")[0];
  if (PDF_EXT_RE.test(cleanUrl)) return "pdf";
  if (IMAGE_EXT_RE.test(cleanUrl)) return "image";
  if (TEXT_EXT_RE.test(cleanUrl)) return "text";
  if (OFFICE_EXT_RE.test(cleanUrl)) return "office";
  return "unknown";
}

/**
 * Responsive web document viewer (web counterpart to mobile `doc-viewer.tsx`).
 * Supports inline PDFs, images, text/code files, and Office viewer fallback,
 * with download, external open, reload, and fullscreen controls.
 */
export const DocumentViewer: React.FC<DocumentViewerProps> = ({
  url,
  name = "Document",
  mimeType,
  height = "h-[70vh]",
  allowDownload = true,
  allowOpenExternal = true,
  allowFullscreen = true,
  className = "",
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const kind = useMemo(() => detectDocumentKind(url, mimeType), [url, mimeType]);

  const frameUrl = useMemo(() => {
    if (!url) return "";
    if (kind === "office" && url.startsWith("http")) {
      return `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`;
    }
    return url;
  }, [kind, url]);

  const handleReload = () => {
    setHasError(false);
    setIsLoading(true);
    setReloadKey((k) => k + 1);
  };

  const containerClass = fullscreen
    ? "fixed inset-0 z-[10040] bg-base-100 flex flex-col"
    : `rounded-2xl border border-base-300 bg-base-100 overflow-hidden flex flex-col ${className}`;

  return (
    <div className={containerClass}>
      {/* Toolbar */}
      <div className="px-4 py-2.5 border-b border-base-300 bg-base-200/50 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <FileText size={16} className="text-primary shrink-0" />
          <span className="text-sm font-semibold text-base-content truncate">
            {name}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleReload}
            aria-label="Reload document"
            title="Reload"
            className="btn btn-xs btn-ghost btn-square"
          >
            <RefreshCw size={14} />
          </button>

          {allowOpenExternal && url && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open in new tab"
              title="Open in new tab"
              className="btn btn-xs btn-ghost btn-square"
            >
              <ExternalLink size={14} />
            </a>
          )}

          {allowDownload && url && (
            <a
              href={url}
              download={name}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Download document"
              title="Download"
              className="btn btn-xs btn-ghost btn-square"
            >
              <Download size={14} />
            </a>
          )}

          {allowFullscreen && (
            <button
              type="button"
              onClick={() => setFullscreen((prev) => !prev)}
              aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
              title={fullscreen ? "Exit fullscreen" : "Fullscreen"}
              className="btn btn-xs btn-ghost btn-square"
            >
              {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          )}
        </div>
      </div>

      {/* Viewer Body */}
      <div
        className={`relative w-full bg-base-200/30 ${
          fullscreen ? "flex-1" : height
        }`}
      >
        {!url ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center text-sm text-base-content/60">
            No document URL provided.
          </div>
        ) : hasError ? (
          <div className="h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
            <FileText size={32} className="text-base-content/40" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-base-content">
                Unable to preview this document inline
              </p>
              <p className="text-xs text-base-content/60">
                You can open it in a new tab or download it directly.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {allowOpenExternal && (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm btn-primary"
                >
                  Open in New Tab
                </a>
              )}
              {allowDownload && (
                <a
                  href={url}
                  download={name}
                  className="btn btn-sm btn-outline"
                >
                  Download
                </a>
              )}
            </div>
          </div>
        ) : kind === "image" ? (
          <div className="w-full h-full flex items-center justify-center p-4 overflow-auto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={reloadKey}
              src={url}
              alt={name}
              onLoad={() => setIsLoading(false)}
              onError={() => {
                setIsLoading(false);
                setHasError(true);
              }}
              className="max-h-full max-w-full object-contain rounded-lg"
            />
          </div>
        ) : (
          <>
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-base-100/70 z-10">
                <Spinner label="Loading document..." />
              </div>
            )}
            <iframe
              key={reloadKey}
              src={frameUrl}
              title={name}
              onLoad={() => setIsLoading(false)}
              onError={() => {
                setIsLoading(false);
                setHasError(true);
              }}
              className="w-full h-full border-0 bg-white"
            />
          </>
        )}
      </div>
    </div>
  );
};

export interface DocumentViewerModalProps {
  open: boolean;
  onClose: () => void;
  url: string;
  name?: string;
  mimeType?: string;
}

/**
 * Convenience modal wrapper around `DocumentViewer` with back-button support via `Modal`.
 */
export const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({
  open,
  onClose,
  url,
  name = "Document Preview",
  mimeType,
}) => {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={name}
      size="5xl"
      bodyClass="p-3 sm:p-4"
    >
      <DocumentViewer
        url={url}
        name={name}
        mimeType={mimeType}
        height="h-[72vh]"
        allowFullscreen={false}
      />
    </Modal>
  );
};

export default DocumentViewer;
