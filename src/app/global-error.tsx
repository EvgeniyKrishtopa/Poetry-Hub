"use client"; // Error boundaries must be Client Components.

import { captureException } from "@sentry/nextjs";
import { useEffect, useLayoutEffect } from "react";

import { applyStoredTheme } from "@/features/theme";
import { CONTENT_LANG } from "@/shared/config/constants";
import { siteConfig } from "@/shared/config/site";
import { ErrorScreen } from "@/shared/ui";

import type { GlobalErrorProps } from "./error.types";
import { geistMono, notoSans, prata } from "./fonts";
import "./globals.css";

// Replaces the root layout when the layout itself throws, so it brings its own document, fonts and styles.
export default function GlobalError({ error }: GlobalErrorProps) {
  // Before the paint, so the screen does not flash in the device's theme (design D2).
  useLayoutEffect(() => {
    applyStoredTheme();
  }, []);

  useEffect(() => {
    console.error(error);
    // A digest marks an error thrown on the server, which `onRequestError` has already reported.
    if (!error.digest) captureException(error);
  }, [error]);

  // A full reload, not the router: the layout that failed has to be requested again.
  function reloadPage() {
    window.location.reload();
  }

  return (
    <html lang={CONTENT_LANG} className={`${notoSans.variable} ${prata.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <title>{siteConfig.name}</title>
        <ErrorScreen isPending={false} onRetry={reloadPage} />
      </body>
    </html>
  );
}
