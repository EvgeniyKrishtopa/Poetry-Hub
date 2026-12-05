// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const CSS_PATH = new URL("../globals.css", import.meta.url);
const REM_PX = 16;
const NARROW_PX = 320;
const TEXT_FULL_PX = 896;
const HOME_FULL_PX = 1024;
const FLUID_VALUE = /--([\w-]+):\s*clamp\(([\d.]+)rem,\s*([\d.]+)rem \+ ([\d.]+)vw,\s*([\d.]+)rem\)/g;
/** The ramps are written with four decimals, so a computed pixel size is off by a fraction. */
const PIXEL_DIGITS = 2;

interface FluidToken {
  readonly minPx: number;
  readonly maxPx: number;
  readonly sizeAt: (viewportPx: number) => number;
}

function toToken([, name, min, base, slope, max]: RegExpMatchArray): [string, FluidToken] {
  const minPx = Number(min) * REM_PX;
  const maxPx = Number(max) * REM_PX;
  const sizeAt = (viewportPx: number): number => {
    const preferred = Number(base) * REM_PX + (Number(slope) * viewportPx) / 100;
    const floored = Math.max(preferred, minPx);
    return Math.min(floored, maxPx);
  };
  return [name, { minPx, maxPx, sizeAt }];
}

const css = readFileSync(CSS_PATH, "utf8");
const matches = [...css.matchAll(FLUID_VALUE)];
const entries = matches.map(toToken);
const tokens = new Map(entries);

function token(name: string): FluidToken {
  const found = tokens.get(name);
  if (!found) throw new Error(`globals.css: no fluid token --${name}`);
  return found;
}

// [token, size at 320 px, full size, the width the full size starts at]
const RAMPS: readonly [string, number, number, number][] = [
  ["text-lg", 16, 18, TEXT_FULL_PX],
  ["text-xl", 18, 20, TEXT_FULL_PX],
  ["text-2xl", 20, 24, TEXT_FULL_PX],
  ["text-3xl", 24, 30, TEXT_FULL_PX],
  ["text-4xl", 28, 36, TEXT_FULL_PX],
  ["text-page-title", 24, 36, TEXT_FULL_PX],
  ["text-button-lg", 14, 16, TEXT_FULL_PX],
  ["spacing-page-x", 16, 24, TEXT_FULL_PX],
  ["spacing-page-y", 32, 64, TEXT_FULL_PX],
  ["spacing-block", 20, 32, TEXT_FULL_PX],
  ["spacing-stack", 16, 24, TEXT_FULL_PX],
  ["text-section-title", 24, 36, HOME_FULL_PX],
  ["text-section-title-large", 28, 40, HOME_FULL_PX],
  ["text-hero-title", 30, 64, HOME_FULL_PX],
  ["spacing-hero-y", 48, 128, HOME_FULL_PX],
  ["section-y", 48, 96, HOME_FULL_PX],
];

// implements FR-8 and NFR-2 of responsive-header-and-layout-polish
describe("fluid size tokens", () => {
  it.each(RAMPS)("--%s grows from %d px at 320 px to %d px at %d px", (name, floorPx, fullPx, fullWidthPx) => {
    const ramp = token(name);

    expect(ramp.minPx).toBe(floorPx);
    expect(ramp.maxPx).toBe(fullPx);
    expect(ramp.sizeAt(NARROW_PX)).toBeCloseTo(floorPx, PIXEL_DIGITS - 1);
    expect(ramp.sizeAt(fullWidthPx)).toBeCloseTo(fullPx, PIXEL_DIGITS - 1);
    expect(ramp.sizeAt((NARROW_PX + fullWidthPx) / 2)).toBeLessThan(fullPx);
  });

  it("leaves body and small text at their default sizes", () => {
    expect(css).not.toMatch(/--text-(base|sm|xs):/);
  });
});
