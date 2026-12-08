import { cacheLife } from "next/cache";
import Link from "next/link";
import type { ReactElement } from "react";

import { ContactDialog } from "@/features/contact";
import { CookieSettingsButton } from "@/features/cookie-consent";
import { siteConfig } from "@/shared/config/site";

import { formatCopyrightYears } from "../../model/copyright-years";
import { COPYRIGHT_SIGN, FOOTER_LINK_LABELS, FOOTER_NAV_LABEL } from "../../model/site-footer-messages";
import {
  FOOTER_LINK_CLASS,
  FOOTER_LINK_ORDER,
  FOOTER_LINK_PATHS,
  SITE_FOUNDING_YEAR,
} from "../../model/site-footer.constants";

// implements NFR-2, NFR-3, NFR-4 of add-site-footer: a Server Component with no client JS, token utilities only,
// and the year read inside its own cache scope so every page stays prerendered.
/** The site footer the root layout renders on every page: copyright notice, the about and privacy links, and the contact and cookie settings buttons. */
export async function SiteFooter(): Promise<ReactElement> {
  "use cache";
  // Cache Components allows `new Date()` during prerender only inside a cache scope. "days" re-renders the
  // footer within a day of 1 January, the lag the spec accepts, and is longer than any page's own lifetime.
  cacheLife("days");

  const years = formatCopyrightYears(SITE_FOUNDING_YEAR, new Date().getUTCFullYear());

  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex w-full max-w-measure-text flex-col items-start gap-x-stack gap-y-2 px-page-x py-stack text-sm text-muted min-[600px]:flex-row min-[600px]:items-center min-[600px]:justify-between min-[600px]:max-[56.25em]:flex-wrap">
        {/* Never squeezed: where both do not fit, the navigation drops under it; in the one-row footer it wraps its items. */}
        <p className="shrink-0">
          {COPYRIGHT_SIGN} {years} {siteConfig.name}
        </p>
        <nav aria-label={FOOTER_NAV_LABEL} className="self-stretch min-[600px]:self-auto">
          {/* One column, two columns from 420 px, one row from 900 px; em, so larger browser text switches later. */}
          <ul className="flex flex-col items-start gap-x-4 gap-y-2 min-[26.25em]:grid min-[26.25em]:grid-cols-[repeat(2,max-content)] min-[26.25em]:gap-y-4 min-[56.25em]:flex min-[56.25em]:flex-row min-[56.25em]:flex-wrap min-[56.25em]:justify-end min-[56.25em]:gap-y-2">
            {FOOTER_LINK_ORDER.map((key) => (
              <li key={key}>
                <Link href={FOOTER_LINK_PATHS[key]} className={FOOTER_LINK_CLASS}>
                  {FOOTER_LINK_LABELS[key]}
                </Link>
              </li>
            ))}
            {/* A Client Component with a constant prop: the cache key stays the same. */}
            <li>
              <ContactDialog triggerClassName={FOOTER_LINK_CLASS} />
            </li>
            {/* Brings its own list items: its failure alert takes a row under all of them. */}
            <CookieSettingsButton triggerClassName={FOOTER_LINK_CLASS} />
          </ul>
        </nav>
      </div>
    </footer>
  );
}
