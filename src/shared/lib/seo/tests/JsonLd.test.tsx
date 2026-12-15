import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { JsonLd } from "../JsonLd/JsonLd";

const HOSTILE_TITLE = "</script><img src=x onerror=alert(1)>";
const JSON_LD_SELECTOR = 'script[type="application/ld+json"]';

describe("JsonLd", () => {
  // implements FR-5 of web-vitals-and-search-visibility
  it("renders one JSON-LD script with the schema.org context before the node's own properties", () => {
    const { container } = render(<JsonLd data={{ "@type": "WebSite", name: "Поэтический Хаб" }} />);

    const scripts = container.querySelectorAll(JSON_LD_SELECTOR);
    expect(scripts).toHaveLength(1);
    expect(JSON.parse(scripts[0].textContent ?? "")).toEqual({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Поэтический Хаб",
    });
  });

  // implements NFR-2 of web-vitals-and-search-visibility
  it("keeps a hostile title inside the script: no other element appears, and the title parses back", () => {
    const { container } = render(<JsonLd data={{ "@type": "CreativeWork", name: HOSTILE_TITLE }} />);

    expect(container.querySelector("img")).toBeNull();
    expect(container.children).toHaveLength(1);
    const script = container.querySelector(JSON_LD_SELECTOR);
    expect(JSON.parse(script?.textContent ?? "").name).toBe(HOSTILE_TITLE);
  });
});
