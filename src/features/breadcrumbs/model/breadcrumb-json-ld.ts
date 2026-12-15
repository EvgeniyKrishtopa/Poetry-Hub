import { toCanonicalUrl, type JsonLdNode } from "@/shared/lib/seo";

import type { BreadcrumbItem } from "./breadcrumb.types";

/** schema.org counts a list's positions from 1. */
const FIRST_POSITION = 1;

/**
 * The shown trail as a `BreadcrumbList`, in the order the page shows it. A link carries its address; the
 * current page, which is not a link on the page, carries none (web-vitals-and-search-visibility D5).
 */
export function buildBreadcrumbJsonLd(items: readonly BreadcrumbItem[]): JsonLdNode {
  const listItems = items.map(
    (item, index): JsonLdNode => ({
      "@type": "ListItem",
      position: FIRST_POSITION + index,
      name: item.label,
      item: item.kind === "link" ? toCanonicalUrl(item.href) : undefined,
    }),
  );

  return { "@type": "BreadcrumbList", itemListElement: listItems };
}
