import { describe, expect, it } from "vitest";

import { ACCOUNT_PATH, ADMIN_PATH } from "@/shared/config/account-paths";
import { API_PATH, AUTH_PATH } from "@/shared/lib/seo";

import { buildRobots } from "../../model/robots-rules";
import { buildSitemapEntries } from "../../model/sitemap-entries";

const SITE_URL = "https://example.org";
const AUTHOR_ID = "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b";
const POEM_ID = "30000000-0000-4000-8000-000000000052";
const COLLECTION_ID = "5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a";

describe("buildRobots", () => {
  // implements FR-8 of seo-metadata
  it("allows the site, disallows exactly the account, auth and api paths, and names the sitemap absolutely", () => {
    expect(buildRobots(SITE_URL)).toEqual({
      rules: { userAgent: "*", allow: "/", disallow: [ACCOUNT_PATH, `${AUTH_PATH}/`, API_PATH] },
      sitemap: "https://example.org/sitemap.xml",
    });
  });

  // implements FR-1 of web-vitals-and-search-visibility
  it("hides no page the sitemap lists: no disallow value is a prefix of a listed path", () => {
    const entries = buildSitemapEntries({
      siteUrl: SITE_URL,
      authorIds: [AUTHOR_ID],
      poemRefs: [{ id: POEM_ID, authorId: AUTHOR_ID, collectionId: COLLECTION_ID, updatedAt: "2026-05-01T10:15:00+00:00" }],
    });
    const listedPaths = entries.map((entry) => new URL(entry.url).pathname);
    const { rules } = buildRobots(SITE_URL);
    const disallowed = [rules].flat().flatMap((rule) => rule.disallow ?? []);

    const hiddenPaths = listedPaths.filter((path) => disallowed.some((prefix) => path.startsWith(prefix)));

    expect(listedPaths).toContain(`/authors/${AUTHOR_ID}/poems/${POEM_ID}`);
    expect(hiddenPaths).toEqual([]);
  });

  // implements FR-8 of seo-metadata
  it("does not name /admin, since the file is public and the path would be announced", () => {
    const serialized = JSON.stringify(buildRobots(SITE_URL));

    expect(serialized).not.toContain(ADMIN_PATH);
  });

  // implements FR-11 of seo-metadata
  it("builds the sitemap line on the given origin", () => {
    const robots = buildRobots("https://poetry.vercel.app");

    expect(robots.sitemap).toBe("https://poetry.vercel.app/sitemap.xml");
  });
});
