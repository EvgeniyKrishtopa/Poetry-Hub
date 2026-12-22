// @vitest-environment node
// implements FR-10 of pre-deploy-security-hardening
import { randomBytes } from "node:crypto";

import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { IMAGE_MAX_BYTES } from "../image-file.constants";
import { reencodeImage } from "../reencode-image";

const WIDTH = 40;
const HEIGHT = 20;
const ROTATED_90_CLOCKWISE = 6;
const PAYLOAD = "TRAILING-PAYLOAD";
const RED = "#ff0000";
const BLUE = "#0000ff";
const NOISE_SIDE = 1500;
const CHANNELS = 3;
// About 4.5 MiB of three-channel noise: over the upload limit, under the buckets' 5 MiB. The copy's cap is the upload
// limit, not the bucket's, so every stored image is within the limit the reader is told (deploy-preparation D1).
const BETWEEN_LIMITS_NOISE_SIDE = 1254;
const BUCKET_MAX_BYTES = 5 * 1024 * 1024;
const LIMIT_WIDTH = 10_000;
const LIMIT_HEIGHT = 5000;
const XMP = '<?xpacket begin=""?><x:xmpmeta xmlns:x="adobe:ns:meta/"></x:xmpmeta><?xpacket end="w"?>';
const DEEP_WIDTH = 6000;
const DEEP_HEIGHT = 4200;
const GPS_EXIF = { IFD3: { GPSLatitudeRef: "N", GPSLatitude: "50/1 27/1 0/1" } };

function blankImage(width = WIDTH, height = HEIGHT, background = "#336699") {
  return sharp({ create: { width, height, channels: CHANNELS, background } });
}

/** Which of red and blue wins in the first pixel of a row. */
async function dominantChannel(image: Buffer, row: number): Promise<"red" | "blue"> {
  const { data, info } = await sharp(image).raw().toBuffer({ resolveWithObject: true });
  const offset = row * info.width * info.channels;
  return data[offset] > data[offset + 2] ? "red" : "blue";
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
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logs a failure with the type and size, and nothing of the file itself", async () => {
    const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const bytes = Buffer.concat([signature, Buffer.from(PAYLOAD)]);
    const file = new File([new Uint8Array(bytes)], "private-name.png");

    await reencodeImage(file, "png");

    expect(console.error).toHaveBeenCalledOnce();
    const line = vi.mocked(console.error).mock.calls[0].join(" ");
    expect(line).toContain(`[image-file] re-encode failed (png, ${bytes.length} bytes): Error`);
    expect(line).not.toContain(PAYLOAD);
    expect(line).not.toContain("private-name");
  });

  it("drops GPS EXIF, the ICC profile and XMP from a JPEG and keeps it a JPEG", async () => {
    const original = await blankImage().withExif(GPS_EXIF).withIccProfile("p3").withXmp(XMP).jpeg().toBuffer();
    const originalMetadata = await sharp(original).metadata();
    expect(originalMetadata.exif).toBeDefined();
    expect(originalMetadata.icc).toBeDefined();
    expect(originalMetadata.xmp).toBeDefined();

    const body = await reencodedBody(original, "jpeg");

    const metadata = await sharp(body).metadata();
    expect(metadata.format).toBe("jpeg");
    expect(metadata.exif).toBeUndefined();
    expect(metadata.icc).toBeUndefined();
    expect(metadata.xmp).toBeUndefined();
  });

  it("accepts an image of exactly 50 million pixels", async () => {
    const original = await blankImage(LIMIT_WIDTH, LIMIT_HEIGHT).png().toBuffer();
    const file = toFile(original);

    await expect(reencodeImage(file, "png")).resolves.toMatchObject({ ok: true });
  });

  it("stores a rotated photo upright with no orientation tag", async () => {
    // Stored lying on its side: red left half, blue right half. A quarter turn clockwise puts red on top.
    const rightHalf = { create: { width: WIDTH / 2, height: HEIGHT, channels: CHANNELS, background: BLUE } } as const;
    const original = await blankImage(WIDTH, HEIGHT, RED)
      .composite([{ input: rightHalf, left: WIDTH / 2, top: 0 }])
      .withMetadata({ orientation: ROTATED_90_CLOCKWISE })
      .jpeg()
      .toBuffer();

    const body = await reencodedBody(original, "jpeg");

    const metadata = await sharp(body).metadata();
    expect(metadata.width).toBe(HEIGHT);
    expect(metadata.height).toBe(WIDTH);
    expect(metadata.orientation).toBeUndefined();
    const top = await dominantChannel(body, 0);
    const bottom = await dominantChannel(body, WIDTH - 1);
    expect(top).toBe("red");
    expect(bottom).toBe("blue");
  });

  // implements FR-3 of web-vitals-and-search-visibility
  it("answers the size of the upright result, not of the file as stored", async () => {
    const original = await blankImage().withMetadata({ orientation: ROTATED_90_CLOCKWISE }).jpeg().toBuffer();
    const file = toFile(original);

    await expect(reencodeImage(file, "jpeg")).resolves.toMatchObject({ ok: true, width: HEIGHT, height: WIDTH });
  });

  it("does not turn an image that has no orientation tag", async () => {
    const original = await blankImage().jpeg().toBuffer();

    const body = await reencodedBody(original, "jpeg");

    const metadata = await sharp(body).metadata();
    expect(metadata.width).toBe(WIDTH);
    expect(metadata.height).toBe(HEIGHT);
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
    const original = await blankImage(LIMIT_WIDTH, LIMIT_HEIGHT + 1).png().toBuffer();
    const file = toFile(original);

    await expect(reencodeImage(file, "png")).resolves.toEqual({ ok: false, reason: "too-many-pixels" });
  });

  // 25.2 million pixels, within the pixel cap, but four 16-bit channels: 201.6 million bytes decoded.
  it("refuses a 16-bit image that would take over 200 million bytes decoded", async () => {
    const original = await blankImage(DEEP_WIDTH, DEEP_HEIGHT).ensureAlpha().toColourspace("rgb16").png().toBuffer();
    const metadata = await sharp(original).metadata();
    expect(metadata.depth).toBe("ushort");
    expect(metadata.channels).toBe(4);
    const file = toFile(original);

    await expect(reencodeImage(file, "png")).resolves.toEqual({ ok: false, reason: "too-many-pixels" });
  });

  it("re-encodes a small 16-bit image", async () => {
    const original = await blankImage().toColourspace("rgb16").png().toBuffer();

    const body = await reencodedBody(original, "png");

    const metadata = await sharp(body).metadata();
    expect(metadata.width).toBe(WIDTH);
  });

  // implements FR-1 of deploy-preparation
  it("refuses a result above the upload limit, even one the bucket would take", async () => {
    // Random pixels do not compress, so the PNG and its copy stay near their raw size.
    const pixels = randomBytes(BETWEEN_LIMITS_NOISE_SIDE * BETWEEN_LIMITS_NOISE_SIDE * CHANNELS);
    const raw = { width: BETWEEN_LIMITS_NOISE_SIDE, height: BETWEEN_LIMITS_NOISE_SIDE, channels: CHANNELS } as const;
    const original = await sharp(pixels, { raw }).png().toBuffer();
    const file = toFile(original);

    expect(original.byteLength).toBeGreaterThan(IMAGE_MAX_BYTES);
    expect(original.byteLength).toBeLessThan(BUCKET_MAX_BYTES);
    await expect(reencodeImage(file, "png")).resolves.toEqual({ ok: false, reason: "output-too-large" });
  });
});
