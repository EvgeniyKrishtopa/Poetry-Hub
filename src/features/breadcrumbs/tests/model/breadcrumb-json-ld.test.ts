import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SITE_URL_ENV } from "@/shared/lib/seo/seo.constants";

import type { BreadcrumbItem } from "../../model/breadcrumb.types";
import { buildBreadcrumbJsonLd } from "../../model/breadcrumb-json-ld";

const SITE_URL = "https://example.org";
const AUTHOR_ID = "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b";

const POEM_TRAIL: readonly BreadcrumbItem[] = [
  { kind: "link", label: "Главная", href: "/" },
  { kind: "link", label: "Авторы", href: "/authors" },
  { kind: "link", label: "Анна Ахматова", href: `/authors/${AUTHOR_ID}` },
  { kind: "current", label: "Осенний сад" },
];

describe("buildBreadcrumbJsonLd", () => {
  beforeEach(() => {
    vi.stubEnv(SITE_URL_ENV, SITE_URL);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("lists the trail's items in order from position 1, an address only for the linked ones", () => {
    const node = JSON.parse(JSON.stringify(buildBreadcrumbJsonLd(POEM_TRAIL)));

    expect(node).toEqual({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Главная", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Авторы", item: `${SITE_URL}/authors` },
        { "@type": "ListItem", position: 3, name: "Анна Ахматова", item: `${SITE_URL}/authors/${AUTHOR_ID}` },
        { "@type": "ListItem", position: 4, name: "Осенний сад" },
      ],
    });
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("keeps the list when the trail ends at the author's item because the poem couldn't be read", () => {
    const trail: readonly BreadcrumbItem[] = [
      { kind: "link", label: "Главная", href: "/" },
      { kind: "link", label: "Авторы", href: "/authors" },
      { kind: "current", label: "Анна Ахматова" },
    ];

    const node = JSON.parse(JSON.stringify(buildBreadcrumbJsonLd(trail)));

    expect(node.itemListElement).toHaveLength(3);
    expect(node.itemListElement[2]).toEqual({ "@type": "ListItem", position: 3, name: "Анна Ахматова" });
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("gives a lowercase address for a link with an uppercase id", () => {
    const trail: readonly BreadcrumbItem[] = [
      { kind: "link", label: "Анна Ахматова", href: `/authors/${AUTHOR_ID.toUpperCase()}` },
      { kind: "current", label: "Осенний сад" },
    ];

    const node = JSON.parse(JSON.stringify(buildBreadcrumbJsonLd(trail)));

    expect(node.itemListElement[0].item).toBe(`${SITE_URL}/authors/${AUTHOR_ID}`);
  });
});
