// @vitest-environment node
// implements FR-10 of pre-deploy-security-hardening
import { randomBytes } from "node:crypto";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { reencodeImage } from "../reencode-image";

const WIDTH = 40;
const HEIGHT = 20;
const ROTATED_90_CLOCKWISE = 6;
const PAYLOAD = "TRAILING-PAYLOAD";
const NOISE_SIDE = 1500;
const CHANNELS = 3;
const OVER_LIMIT_WIDTH = 10_000;
const OVER_LIMIT_HEIGHT = 5001;
const GPS_EXIF = { IFD3: { GPSLatitudeRef: "N", GPSLatitude: "50/1 27/1 0/1" } };

function blankImage(width = WIDTH, height = HEIGHT) {
  return sharp({ create: { width, height, channels: CHANNELS, background: "#336699" } });
}

function toFile(bytes: Buffer): File {
  return new File([new Uint8Array(bytes)], "image");
}

async function reencodedBody(bytes: Buffer, type: "png" | "jpeg"): Promise<Buffer> {
  const file = toFile(bytes);
  const result = await reencodeImage(file, type);
  if (!result.ok) throw new Error(`refused: ${result.reason}`);
  return result.body;
}

describe("reencodeImage", () => {
  it("drops GPS EXIF from a JPEG and keeps it a JPEG", async () => {
    const original = await blankImage().withExif(GPS_EXIF).jpeg().toBuffer();
    const originalMetadata = await sharp(original).metadata();
    expect(originalMetadata.exif).toBeDefined();

    const body = await reencodedBody(original, "jpeg");

    const metadata = await sharp(body).metadata();
    expect(metadata.format).toBe("jpeg");
    expect(metadata.exif).toBeUndefined();
  });

  it("stores a rotated photo upright with no orientation tag", async () => {
    const original = await blankImage().withMetadata({ orientation: ROTATED_90_CLOCKWISE }).jpeg().toBuffer();

    const body = await reencodedBody(original, "jpeg");

    const metadata = await sharp(body).metadata();
    expect(metadata.width).toBe(HEIGHT);
    expect(metadata.height).toBe(WIDTH);
    expect(metadata.orientation).toBeUndefined();
  });

  it("drops bytes appended after a PNG and keeps it a PNG", async () => {
    const png = await blankImage().png().toBuffer();
    const original = Buffer.concat([png, Buffer.from(PAYLOAD)]);

    const body = await reencodedBody(original, "png");

    const metadata = await sharp(body).metadata();
    expect(metadata.format).toBe("png");
    expect(body.includes(PAYLOAD)).toBe(false);
  });

  it("refuses a PNG signature with no decodable image", async () => {
    const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const file = toFile(Buffer.concat([signature, Buffer.from(PAYLOAD)]));

    await expect(reencodeImage(file, "png")).resolves.toEqual({ ok: false, reason: "undecodable" });
  });

  it("refuses a JPEG cut off half way", async () => {
    const jpeg = await blankImage(NOISE_SIDE, NOISE_SIDE).jpeg().toBuffer();
    const half = jpeg.subarray(0, Math.floor(jpeg.length / 2));
    const file = toFile(half);

    await expect(reencodeImage(file, "jpeg")).resolves.toEqual({ ok: false, reason: "undecodable" });
  });

  it("refuses an image over 50 million pixels", async () => {
    const original = await blankImage(OVER_LIMIT_WIDTH, OVER_LIMIT_HEIGHT).png().toBuffer();
    const file = toFile(original);

    await expect(reencodeImage(file, "png")).resolves.toEqual({ ok: false, reason: "too-many-pixels" });
  });

  it("refuses a result above the bucket's size limit", async () => {
    // Random pixels do not compress, so the PNG stays near its raw size, above 5 MiB.
    const pixels = randomBytes(NOISE_SIDE * NOISE_SIDE * CHANNELS);
    const raw = { width: NOISE_SIDE, height: NOISE_SIDE, channels: CHANNELS } as const;
    const original = await sharp(pixels, { raw }).png().toBuffer();
    const file = toFile(original);

    await expect(reencodeImage(file, "png")).resolves.toEqual({ ok: false, reason: "output-too-large" });
  });
});
