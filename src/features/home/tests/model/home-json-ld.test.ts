import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { siteConfig } from "@/shared/config/site";
import { DEFAULT_SHARE_IMAGE_PATH, SITE_URL_ENV } from "@/shared/lib/seo/seo.constants";

import { buildHomeJsonLd } from "../../model/home-json-ld";

const SITE_URL = "https://example.org";

describe("buildHomeJsonLd", () => {
  beforeEach(() => {
    vi.stubEnv(SITE_URL_ENV, SITE_URL);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("gives a WebSite and an Organization with the site's name and absolute address, the latter with the logo", () => {
    const node = buildHomeJsonLd();

    expect(node).toEqual({
      "@graph": [
        {
          "@type": "WebSite",
          name: siteConfig.name,
          url: `${SITE_URL}/`,
          description: siteConfig.description,
        },
        {
          "@type": "Organization",
          name: siteConfig.name,
          url: `${SITE_URL}/`,
          logo: `${SITE_URL}${DEFAULT_SHARE_IMAGE_PATH}`,
        },
      ],
    });
  });
});
