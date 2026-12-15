"use client";

import React, { useEffect, useRef, useState } from "react";
import { useAuthStore, type User } from "../../store/useAuthStore";
import { useLanguageStore } from "../../store/useLanguageStore";
import { useUiStore } from "../../store/useUiStore";
import { translate } from "../../i18n/translate";
import { toast } from "../../utils/toast";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      shape?: "rectangular" | "pill" | "circle" | "square";
      logo_alignment?: "left" | "center";
      width?: number;
      locale?: string;
    },
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

function loadGisScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject();
  if (window.google?.accounts?.id) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_SRC}"]`,
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject();
    document.head.appendChild(script);
  });
}

export interface GoogleAuthButtonProps {
  isLogin?: boolean;
  onSuccess?: (user: User | null) => void;
  className?: string;
}

export default function GoogleAuthButton({
  isLogin = true,
  onSuccess,
  className = "",
}: GoogleAuthButtonProps) {
  const language = useLanguageStore((s) => s.language);
  const theme = useUiStore((s) => s.theme);
  const { googleLogin } = useAuthStore();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const onSuccessRef = useRef(onSuccess);
  const renderedWidthRef = useRef<number>(0);

  const [gisReady, setGisReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  onSuccessRef.current = onSuccess;

  const clientId = (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "").trim();

  useEffect(() => {
    if (!clientId) return;

    let cancelled = false;

    const renderGisButton = () => {
      if (
        cancelled ||
        !window.google?.accounts?.id ||
        !containerRef.current ||
        !wrapperRef.current
      ) {
        return;
      }

      const availableWidth = wrapperRef.current.clientWidth;
      if (!availableWidth) return;

      const width = Math.min(Math.max(Math.floor(availableWidth), 200), 400);
      if (
        renderedWidthRef.current > 0 &&
        Math.abs(width - renderedWidthRef.current) < 4
      ) {
        return;
      }

      renderedWidthRef.current = width;
      containerRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: theme === "dark" ? "filled_black" : "outline",
        size: "large",
        text: isLogin ? "continue_with" : "signup_with",
        shape: "rectangular",
        logo_alignment: "center",
        width,
        locale: language === "hi" ? "hi" : "en",
      });
    };

    const initButton = async () => {
      try {
        await loadGisScript();
        if (cancelled || !window.google?.accounts?.id || !containerRef.current) {
          return;
        }

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response: GoogleCredentialResponse) => {
            const idToken = response?.credential;
            if (!idToken) {
              toast.error(
                translate("web.auth.googleFailed", "Google authentication failed"),
              );
              return;
            }
            setSubmitting(true);
            try {
              const ok = await googleLogin(idToken);
              if (ok) {
                const loggedInUser = useAuthStore.getState().user;
                toast.success(
                  translate("common.success", "Success"),
                  translate(
                    "auth.welcome_back",
                    { name: loggedInUser?.name || "User" },
                    `Welcome back, ${loggedInUser?.name || "User"}!`,
                  ),
                );
                onSuccessRef.current?.(loggedInUser);
              } else {
                const authErr = useAuthStore.getState().error;
                toast.error(
                  authErr ||
                    translate(
                      "web.auth.googleFailed",
                      "Google authentication failed",
                    ),
                );
              }
            } finally {
              setSubmitting(false);
            }
          },
        });

        renderedWidthRef.current = 0;
        renderGisButton();
        setGisReady(true);
      } catch {
        setGisReady(false);
      }
    };

    void initButton();

    const resizeObserver =
      typeof ResizeObserver !== "undefined" && wrapperRef.current
        ? new ResizeObserver(() => {
            if (window.google?.accounts?.id) {
              renderGisButton();
            }
          })
        : null;

    if (resizeObserver && wrapperRef.current) {
      resizeObserver.observe(wrapperRef.current);
    }

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
    };
  }, [clientId, googleLogin, isLogin, theme, language]);

  const handleFallbackClick = () => {
    if (!clientId) {
      toast.error(
        translate(
          "web.auth.googleNotConfigured",
          "Google Sign-In is not configured. Set NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.",
        ),
      );
      return;
    }
    toast.info(
      translate(
        "web.auth.googleFailed",
        "Google authentication could not initialize on this browser",
      ),
    );
  };

  return (
    <div
      ref={wrapperRef}
      className={`w-full max-w-full relative overflow-hidden ${className}`}
    >
      {/* Official GIS button mounts here when script + Client ID are available */}
      <div
        ref={containerRef}
        className={`w-full max-w-full min-h-[44px] overflow-hidden ${
          gisReady && !submitting ? "flex justify-center" : "hidden"
        }`}
      />

      {/* Custom fallback button */}
      {(!gisReady || submitting) && (
        <button
          type="button"
          disabled={submitting}
          onClick={handleFallbackClick}
          className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-2xl border border-base-300 bg-base-100 hover:bg-base-200/70 transition-all text-sm font-semibold text-base-content"
        >
          {submitting ? (
            <span className="loading loading-spinner loading-sm text-primary" />
          ) : (
            <>
              <svg
                className="w-5 h-5 shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>
                {isLogin
                  ? translate(
                      "web.auth.continueWithGoogle",
                      "Continue with Google",
                    )
                  : translate("web.auth.signupWithGoogle", "Sign up with Google")}
              </span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
