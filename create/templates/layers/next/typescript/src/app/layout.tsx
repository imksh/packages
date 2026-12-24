import React, { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Toaster } from "react-hot-toast";
import Scroll from "../components/common/Scroll";
import AppProviders from "../components/common/AppProviders";
import { NavigationProgress } from "../components/common/NavigationProgress";
import "../index.css";
import appConfig from "../config/appConfig";

export const metadata: Metadata = {
  title: appConfig.app.name,
  description: appConfig.app.description || "A Next.js starter kit with App Router",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#2563eb",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <meta name="application-name" content={appConfig.app.name} />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content={appConfig.app.name} />
        <meta name="format-detection" content="telephone=no" />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="apple-touch-icon" href="/icon-192x192.png" />
      </head>
      <body>
        <div className="min-h-screen bg-base-100 text-base-content font-sans">
          <Toaster position="top-right" />
          <Suspense fallback={null}>
            <NavigationProgress />
          </Suspense>
          <Scroll />
          <AppProviders />
          {children}
        </div>
      </body>
    </html>
  );
}
