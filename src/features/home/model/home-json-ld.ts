import { HOME_PATH } from "@/shared/config/constants";
import { siteConfig } from "@/shared/config/site";
import { DEFAULT_SHARE_IMAGE_PATH, toCanonicalUrl, type JsonLdNode } from "@/shared/lib/seo";

/**
 * The home page's `WebSite` and `Organization`, as one `@graph` so the page carries a single block. The
 * organization's logo is the default share image, the only picture of the site's own (web-vitals-and-search-visibility D5).
 */
export function buildHomeJsonLd(): JsonLdNode {
  const url = toCanonicalUrl(HOME_PATH);
  const website: JsonLdNode = {
    "@type": "WebSite",
    name: siteConfig.name,
    url,
    description: siteConfig.description,
  };
  const organization: JsonLdNode = {
    "@type": "Organization",
    name: siteConfig.name,
    url,
    logo: toCanonicalUrl(DEFAULT_SHARE_IMAGE_PATH),
  };

  return { "@graph": [website, organization] };
}
