"use client";
import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useAuthStore, type User } from "../../store/useAuthStore";
import { useLanguageStore } from "../../store/useLanguageStore";
import { useUiStore } from "../../store/useUiStore";
import { translate } from "../../i18n/translate";
import { toast } from "../../utils/toast";
import { Button } from "../ui/Button";

export type LoginMode = "login" | "signup";

export interface GoogleAuthResult {
  success: boolean;
  user?: User | null;
}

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
  loginMode?: LoginMode;
  isLogin?: boolean;
  onSuccess?: (res: GoogleAuthResult) => void;
}

export default function GoogleAuthButton({
  loginMode = "login",
  isLogin = true,
  onSuccess,
}: GoogleAuthButtonProps) {
  const language = useLanguageStore((s) => s.language);
  const theme = useUiStore((s) => s.theme);
  const { googleLogin } = useAuthStore();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<LoginMode>(loginMode);
  const onSuccessRef = useRef(onSuccess);
  const renderedWidthRef = useRef<number>(0);

  const [gisReady, setGisReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  modeRef.current = loginMode;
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
        if (
          cancelled ||
          !window.google?.accounts?.id ||
          !containerRef.current
        ) {
          return;
        }

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response: GoogleCredentialResponse) => {
            const idToken = response?.credential;
            if (!idToken) {
              toast.error(
                translate(
                  "web.auth.googleFailed",
                  "Google authentication failed",
                ),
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
                onSuccessRef.current?.({ success: true, user: loggedInUser });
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
      className="w-full max-w-full relative overflow-hidden"
    >
      {/* Official GIS button mounts here when script + Client ID are available */}
      <div
        ref={containerRef}
        className={`w-full max-w-full min-h-[44px] overflow-hidden ${
          gisReady && !submitting ? "flex justify-center" : "hidden"
        }`}
      />

      {/* Custom fallback styled matching mobile GoogleAuthButton */}
      {(!gisReady || submitting) && (
        <Button
          type="button"
          variant="outline"
          fullWidth
          isLoading={submitting}
          onClick={handleFallbackClick}
          className="h-auto py-3 px-4 rounded-2xl border-base-300 bg-base-100 hover:bg-base-200/70 text-sm font-semibold text-base-content gap-2.5"
        >
          <Image
            src="/google.png"
            alt="Google"
            width={20}
            height={20}
            className="w-5 h-5 object-contain"
          />
          <span>
            {isLogin
              ? translate("web.auth.continueWithGoogle", "Continue with Google")
              : translate("web.auth.signupWithGoogle", "Sign up with Google")}
          </span>
        </Button>
      )}
    </div>
  );
}
