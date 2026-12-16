import type { NextConfig } from "next";

import { IMAGE_QUALITY } from "./src/shared/config/constants";
import { buildContentfulImagePatterns } from "./src/shared/config/contentful-image-patterns";
import { HTML_LIMITED_BOTS } from "./src/shared/config/html-limited-bots";
import { buildSupabaseImagePatterns } from "./src/shared/config/supabase-image-patterns";

// implements NFR-1 of migrate-to-cache-components
const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Responses don't name the framework.
  poweredByHeader: false,
  cacheComponents: true,
  // A link prefetches one shared shell per route, not every target page; the next major does this by default.
  partialPrefetching: true,
  reactCompiler: true,
  // These user agents wait for the metadata and get it inside `<head>`; everyone else gets the prerendered shell.
  htmlLimitedBots: HTML_LIMITED_BOTS,
  experimental: {
    // `next dev` would add upgrade instructions for AI agents to AGENTS.md. Versions are watched by
    // `deps:outdated` and `deps:audit` instead.
    agentUpgrade: false,
    serverActions: {
      // An author photo (at most 5 MiB) travels inside a Server Action's body, plus multipart overhead.
      // The default 1 MB would reject it before the action's own checks run.
      bodySizeLimit: "6mb",
    },
  },
  images: {
    // Read at build time: a build without the URL or the space id (CI) allows no remote host for it, and its
    // images don't render. The runtime must have the same values (docs/environment.md).
    remotePatterns: [
      ...buildSupabaseImagePatterns(process.env.NEXT_PUBLIC_SUPABASE_URL),
      ...buildContentfulImagePatterns(process.env.CONTENTFUL_SPACE_ID),
    ],
    // AVIF first: smaller than WebP at the same quality; browsers without it get WebP.
    formats: ["image/avif", "image/webp"],
    qualities: [IMAGE_QUALITY],
  },
};

export default nextConfig;
