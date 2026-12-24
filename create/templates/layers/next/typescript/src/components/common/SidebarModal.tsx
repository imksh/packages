"use client";
import React, { useEffect, ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { IoClose } from "react-icons/io5";
import { useUiStore } from "../../store/useUiStore";
import { useModalBackHandler } from "../../hooks/useModalBackHandler";

export type SidebarModalSide = "left" | "right";

export interface SidebarModalProps {
  isOpen: boolean;
  onClose: () => void;
  side?: SidebarModalSide;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  width?: string;
  showCloseButton?: boolean;
  closeOnBackdrop?: boolean;
  closeOnEsc?: boolean;
  className?: string;
  header?: ReactNode;
  headerActions?: ReactNode;
  headerClassName?: string;
  footer?: ReactNode;
  bodyClassName?: string;
  hasBackdrop?: boolean;
  backdropBlur?: boolean;
  zIndex?: number | string;
  showBorder?: boolean;
}

export const SidebarModal: React.FC<SidebarModalProps> = ({
  isOpen,
  onClose,
  side = "right",
  title,
  description,
  children,
  width = "w-full sm:w-[420px]",
  showCloseButton = true,
  closeOnBackdrop = true,
  closeOnEsc = true,
  zIndex = 50,
  className = "",
  header,
  headerActions,
  headerClassName = "p-4",
  footer,
  bodyClassName = "p-4 space-y-4",
  hasBackdrop = true,
  backdropBlur = true,
  showBorder = true,
}) => {
  const setModalOpen = useUiStore((state) => state.setModalOpen);
  const videoFullscreenActive = useUiStore(
    (state) => state.videoFullscreenActive,
  );

  useModalBackHandler(isOpen, onClose);

  // Sync with global UI store modal state for scroll locking
  useEffect(() => {
    if (isOpen) {
      setModalOpen(true);
      return () => {
        setModalOpen(false);
      };
    }
  }, [isOpen, setModalOpen]);

  // Handle ESC key
  useEffect(() => {
    if (!isOpen || !closeOnEsc || videoFullscreenActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isOpen, closeOnEsc, videoFullscreenActive, onClose]);

  const slideVariants = {
    hidden: {
      x: side === "right" ? "100%" : "-100%",
      opacity: 0.7,
    },
    visible: {
      x: 0,
      opacity: 1,
      transition: {
        type: "spring",
        damping: 30,
        stiffness: 300,
        mass: 0.8,
      },
    },
    exit: {
      x: side === "right" ? "100%" : "-100%",
      opacity: 0.5,
      transition: {
        type: "tween",
        duration: 0.22,
        ease: "easeInOut",
      },
    },
  };

  const backdropVariants = {
    hidden: {
      opacity: 0,
      ...(backdropBlur ? { backdropFilter: "blur(0px)" } : {}),
    },
    visible: {
      opacity: 1,
      ...(backdropBlur ? { backdropFilter: "blur(4px)" } : {}),
      transition: { duration: 0.2, ease: "easeOut" as const },
    },
    exit: {
      opacity: 0,
      ...(backdropBlur ? { backdropFilter: "blur(0px)" } : {}),
      transition: { duration: 0.18, ease: "easeIn" as const },
    },
  };

  const content = (
    <AnimatePresence>
      {isOpen && (
        <div
          className={`fixed inset-0 ${videoFullscreenActive ? "overflow-visible" : "overflow-hidden"}`}
          style={{
            zIndex: videoFullscreenActive ? 10070 : Number(zIndex) || 50,
          }}
        >
          {/* Backdrop */}
          {hasBackdrop && (
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/40"
              onClick={() => {
                if (closeOnBackdrop) onClose();
              }}
            />
          )}

          {/* Sliding Panel */}
          <div
            className={`fixed inset-y-0 ${
              side === "right" ? "right-0 justify-end" : "left-0 justify-start"
            } w-full pointer-events-none flex`}
          >
            <motion.div
              variants={slideVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className={`
                pointer-events-auto relative h-full max-w-full flex flex-col bg-base-100 border-base-300 shadow-xl ${
                  videoFullscreenActive ? "overflow-visible" : "overflow-hidden"
                }
                ${showBorder ? (side === "right" ? "border-l" : "border-r") : ""}
                ${width}
                ${className}
              `}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Optional Custom Header or Default Header */}
              {header ? (
                <div className="shrink-0">{header}</div>
              ) : title ? (
                <div
                  className={`flex items-center justify-between border-b border-base-300 bg-base-200/40 shrink-0 ${headerClassName}`}
                >
                  <div className="flex-1 min-w-0 pr-2">
                    <h2 className="text-base font-bold text-base-content truncate">
                      {title}
                    </h2>
                    {description && (
                      <p className="text-xs text-base-content/60 truncate mt-0.5">
                        {description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {headerActions}
                    {showCloseButton && (
                      <button
                        type="button"
                        className="btn btn-circle btn-sm btn-error btn-soft text-error/70 hover:text-error hover:bg-error/20 hover:shadow-sm hover:rotate-180 transition-transform duration-200"
                        onClick={onClose}
                        title="Close"
                      >
                        <IoClose size={18} />
                      </button>
                    )}
                  </div>
                </div>
              ) : showCloseButton ? (
                <button
                  type="button"
                  className="btn btn-circle btn-sm btn-error btn-soft text-error/70 hover:text-error hover:bg-error/20 hover:shadow-sm hover:rotate-180 transition-transform duration-200"
                  onClick={onClose}
                  title="Close"
                >
                  <IoClose size={18} />
                </button>
              ) : null}

              {/* Scrollable Body */}
              <div className={`flex-1 overflow-y-auto ${bodyClassName}`}>
                {children}
              </div>

              {/* Optional Footer */}
              {footer && (
                <div className="p-4 border-t border-base-300 bg-base-200/30 shrink-0">
                  {footer}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );

  return typeof document !== "undefined"
    ? createPortal(content, document.body)
    : null;
};

export default SidebarModal;
