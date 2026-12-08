import type { Metadata } from "next";
import { Literata } from "next/font/google";

import { AdminNavLink } from "@/features/admin";
import { HeaderAuthLinks } from "@/features/auth";
import { AuthorsNavLink } from "@/features/authors";
import { CookieConsent } from "@/features/cookie-consent";
import { SiteFooter } from "@/features/site-footer";
import { SiteHeader } from "@/features/site-header";
import { CONTENT_LANG } from "@/shared/config/constants";
import { siteConfig } from "@/shared/config/site";
import { TITLE_TEMPLATE, getSiteUrl } from "@/shared/lib/seo";
import { HydrationMarker } from "@/shared/ui";

import { geistMono, geistSans } from "./fonts";
import { Providers } from "./providers";
import "./globals.css";

// The home sections' heading face: only the two weights the headings use, with Georgia as the fallback in `--font-serif`.
const literata = Literata({
  variable: "--font-literata",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600"],
});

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
    <html
      lang={CONTENT_LANG}
      className={`${geistSans.variable} ${geistMono.variable} ${literata.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <HydrationMarker />
        <Providers>
          <SiteHeader>
            <AuthorsNavLink />
            <HeaderAuthLinks adminLink={<AdminNavLink />} />
          </SiteHeader>
          {breadcrumbs}
          {children}
          <SiteFooter />
          {/* Last, and sticky: it stays at the bottom of the viewport and rests below the footer at the page's end. */}
          <CookieConsent />
        </Providers>
      </body>
    </html>
  );
}
