import { describe, expect, it } from "vitest";

import { serializeJsonLd } from "../serialize-json-ld";

const HOSTILE_TITLE = "</script><img src=x onerror=alert(1)>";

// Built from the code points: typed as characters they would be invisible in this file.
const LINE_SEPARATOR = String.fromCharCode(0x2028);
const PARAGRAPH_SEPARATOR = String.fromCharCode(0x2029);

describe("serializeJsonLd", () => {
  // implements NFR-2 of web-vitals-and-search-visibility
  it("holds no closing script tag for a hostile title, and parsing gives the title back unchanged", () => {
    const text = serializeJsonLd({ "@type": "CreativeWork", name: HOSTILE_TITLE });

    expect(text).not.toContain("</script>");
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual({ "@type": "CreativeWork", name: HOSTILE_TITLE });
  });

  // implements NFR-2 of web-vitals-and-search-visibility
  it.each([
    ["a less-than sign", "<"],
    ["a greater-than sign", ">"],
    ["an ampersand", "&"],
    ["the line separator", LINE_SEPARATOR],
    ["the paragraph separator", PARAGRAPH_SEPARATOR],
  ])("escapes %s and gives it back on parsing", (_name, character) => {
    const value = `before${character}after`;

    const text = serializeJsonLd({ name: value });

    expect(text).not.toContain(character);
    expect(JSON.parse(text)).toEqual({ name: value });
  });

  // implements NFR-2 of web-vitals-and-search-visibility
  it("escapes a hostile string inside a nested node and a list", () => {
    const node = { author: { name: HOSTILE_TITLE }, hasPart: [{ name: HOSTILE_TITLE }] };

    const text = serializeJsonLd(node);

    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual(node);
  });

  // implements NFR-2 of web-vitals-and-search-visibility
  it("leaves Russian text and ordinary punctuation as they are", () => {
    const text = serializeJsonLd({ name: "Осенний сад, «тишина»" });

    expect(text).toBe('{"name":"Осенний сад, «тишина»"}');
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("leaves out a property set to undefined", () => {
    const text = serializeJsonLd({ name: "Осень", description: undefined });

    expect(JSON.parse(text)).toEqual({ name: "Осень" });
  });
});
