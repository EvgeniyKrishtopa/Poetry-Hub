import type { Metadata } from "next";

import { AdminNavLink, NotAdminOnly } from "@/features/admin";
import { SiteAnalytics } from "@/features/analytics";
import { HeaderAuthLinks } from "@/features/auth";
import { AuthorsNavLink } from "@/features/authors";
import { CookieConsent } from "@/features/cookie-consent";
import { SiteFooter } from "@/features/site-footer";
import { SiteHeader } from "@/features/site-header";
import { ThemeScript, ThemeToggle } from "@/features/theme";
import { CONTENT_LANG } from "@/shared/config/constants";
import { siteConfig } from "@/shared/config/site";
import { TITLE_TEMPLATE, getSiteUrl } from "@/shared/lib/seo";
import { HydrationMarker } from "@/shared/ui";

import { geistMono, notoSans, prata } from "./fonts";
import { Providers } from "./providers";
import "./globals.css";

// Only the base and the title template live here: a field set on the root is inherited by every page, the
// signed-in ones included, so each public page sets its own description, canonical and card (seo-metadata D2).
// A function, not an object, so the site address is read when the metadata is built, not at import (D10).
export function generateMetadata(): Metadata {
  const siteUrl = getSiteUrl();
  return {
    metadataBase: new URL(siteUrl),
    title: { default: siteConfig.name, template: TITLE_TEMPLATE },
  };
}

export default function RootLayout({ children, breadcrumbs }: LayoutProps<"/">) {
  return (
    // The head script may set `data-theme` before React reads the document (design D2).
    <html
      lang={CONTENT_LANG}
      className={`${notoSans.variable} ${prata.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-full flex-col">
        <HydrationMarker />
        <Providers>
          <SiteHeader settings={<ThemeToggle />}>
            <AuthorsNavLink />
            <HeaderAuthLinks adminLink={<AdminNavLink />} />
          </SiteHeader>
          {breadcrumbs}
          {children}
          <SiteFooter />
          {/* Fixed to the bottom of the viewport, out of the page's flow, so it never moves the footer. */}
          <CookieConsent />
          {/* The admin's visits are not counted, and only the server knows who is asking. */}
          <NotAdminOnly>
            <SiteAnalytics />
          </NotAdminOnly>
        </Providers>
      </body>
    </html>
  );
}
