// @vitest-environment node
import { statSync } from "node:fs";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { WORK_COVER_HEIGHT, WORK_COVER_PLACEHOLDER_PATH, WORK_COVER_WIDTH } from "../model/home.constants";

const PLACEHOLDER_FILE = `public${WORK_COVER_PLACEHOLDER_PATH}`;
const MIN_WIDTH = 1200;
const MAX_BYTES = 400 * 1024;
const RATIO_DIGITS = 2;

// implements NFR-1 of uniform-featured-covers
describe("the shared cover picture's file", () => {
  it("is a JPEG in the cover box's ratio, wide enough for a sharp card", async () => {
    const { format, width, height } = await sharp(PLACEHOLDER_FILE).metadata();

    expect(format).toBe("jpeg");
    expect(width).toBeGreaterThanOrEqual(MIN_WIDTH);
    expect(width / height).toBeCloseTo(WORK_COVER_WIDTH / WORK_COVER_HEIGHT, RATIO_DIGITS);
  });

  it("is light enough for a phone", () => {
    const { size } = statSync(PLACEHOLDER_FILE);

    expect(size).toBeLessThanOrEqual(MAX_BYTES);
  });
});
