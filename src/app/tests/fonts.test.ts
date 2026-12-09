import { describe, expect, it, vi } from "vitest";

// Each loader returns the options it was called with, so the test reads what `fonts.ts` asked for.
vi.mock("next/font/google", () => {
  const echo = (options: object) => options;
  return { Noto_Sans: echo, Prata: echo, Geist_Mono: echo };
});

const { geistMono, notoSans, prata } = await import("../fonts");

describe("fonts", () => {
  // implements FR-4 of vintage-design-upgrade (visual-identity): both faces cover Cyrillic
  it.each([
    ["Noto Sans", notoSans],
    ["Prata", prata],
  ])("%s covers Latin and Cyrillic", (_name, font) => {
    expect(font).toMatchObject({ subsets: expect.arrayContaining(["latin", "cyrillic"]) });
  });

  // implements FR-4 of vintage-design-upgrade (visual-identity): one real weight, so no bold is ever drawn
  it("loads Prata in its single regular weight only", () => {
    expect(prata).toMatchObject({ variable: "--font-prata", weight: "400" });
  });

  // implements FR-4 of vintage-design-upgrade (visual-identity)
  it("exposes each face under the CSS variable the tokens read", () => {
    expect(notoSans).toMatchObject({ variable: "--font-noto-sans" });
    expect(geistMono).toMatchObject({ variable: "--font-geist-mono" });
  });
});
