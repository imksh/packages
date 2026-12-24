"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { GestureWrapper } from "./GestureWrapper";
import { useModalBackHandler } from "../../hooks/useModalBackHandler";
import { useUiStore } from "../../store/useUiStore";

export interface ImageViewerItem {
  src: string;
  alt?: string;
  caption?: string;
}

export interface ImageViewerProps {
  open: boolean;
  onClose: () => void;
  images: Array<string | ImageViewerItem>;
  initialIndex?: number;
}

function normalizeImage(item: string | ImageViewerItem): ImageViewerItem {
  return typeof item === "string" ? { src: item } : item;
}

/**
 * Fullscreen image lightbox supporting zoom, rotation, keyboard arrows,
 * mobile swipe navigation via `GestureWrapper`, and back-button close.
 */
export const ImageViewer: React.FC<ImageViewerProps> = ({
  open,
  onClose,
  images,
  initialIndex = 0,
}) => {
  const setModalOpen = useUiStore((s) => s.setModalOpen);
  const [index, setIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);

  useModalBackHandler(open, onClose);

  useEffect(() => {
    if (open) {
      setIndex(Math.min(Math.max(0, initialIndex), Math.max(0, images.length - 1)));
      setScale(1);
      setRotation(0);
      setModalOpen(true);
      return () => setModalOpen(false);
    }
  }, [open, initialIndex, images.length, setModalOpen]);

  const normalized = images.map(normalizeImage);
  const current = normalized[index];
  const hasMultiple = normalized.length > 1;

  const goPrev = () => {
    if (!hasMultiple) return;
    setScale(1);
    setRotation(0);
    setIndex((prev) => (prev - 1 + normalized.length) % normalized.length);
  };

  const goNext = () => {
    if (!hasMultiple) return;
    setScale(1);
    setRotation(0);
    setIndex((prev) => (prev + 1) % normalized.length);
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  if (!open || !current || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.alt || "Image viewer"}
      className="fixed inset-0 z-[10050] bg-black/90 backdrop-blur-sm flex flex-col text-white select-none"
    >
      {/* Top Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div className="text-xs sm:text-sm font-medium text-white/80 truncate">
          {hasMultiple ? `${index + 1} / ${normalized.length}` : ""}
          {current.caption ? ` — ${current.caption}` : ""}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.5, s - 0.25))}
            aria-label="Zoom out"
            className="btn btn-sm btn-circle btn-ghost text-white hover:bg-white/10"
          >
            <ZoomOut size={16} />
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(3, s + 0.25))}
            aria-label="Zoom in"
            className="btn btn-sm btn-circle btn-ghost text-white hover:bg-white/10"
          >
            <ZoomIn size={16} />
          </button>
          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            aria-label="Rotate"
            className="btn btn-sm btn-circle btn-ghost text-white hover:bg-white/10"
          >
            <RotateCw size={16} />
          </button>
          <a
            href={current.src}
            download
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Download image"
            className="btn btn-sm btn-circle btn-ghost text-white hover:bg-white/10"
          >
            <Download size={16} />
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            className="btn btn-sm btn-circle btn-ghost text-white hover:bg-white/15 ml-1"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Main Viewport */}
      <GestureWrapper
        touchAction="none"
        onDoubleTap={() => setScale((s) => (s > 1 ? 1 : 2))}
        onSwipeLeft={goNext}
        onSwipeRight={goPrev}
        onSwipeDown={() => {
          if (scale === 1) onClose();
        }}
        className="relative flex-1 flex items-center justify-center overflow-hidden p-4"
      >
        {hasMultiple && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous image"
            className="hidden sm:flex btn btn-circle btn-sm bg-black/50 border-white/20 text-white hover:bg-black/75 absolute left-4 z-10"
          >
            <ChevronLeft size={18} />
          </button>
        )}

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.src}
          alt={current.alt || "Preview"}
          style={{
            transform: `scale(${scale}) rotate(${rotation}deg)`,
          }}
          className="max-h-full max-w-full object-contain transition-transform duration-200"
        />

        {hasMultiple && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Next image"
            className="hidden sm:flex btn btn-circle btn-sm bg-black/50 border-white/20 text-white hover:bg-black/75 absolute right-4 z-10"
          >
            <ChevronRight size={18} />
          </button>
        )}
      </GestureWrapper>
    </div>,
    document.body,
  );
};

export default ImageViewer;
