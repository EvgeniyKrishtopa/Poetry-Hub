import "server-only";

import sharp from "sharp";

import { IMAGE_MAX_BYTES } from "./image-file.constants";
import type { ImageFileError, ImageType, ReencodeResult } from "./image-file.types";

/** Caps the memory a small file with huge dimensions can make the server allocate. */
const MAX_INPUT_PIXELS = 50_000_000;

/**
 * The same bound in memory, for deep samples a pixel count misses. Every 8-bit image within the pixel cap fits:
 * four channels of 50 million pixels are exactly this.
 */
const MAX_DECODED_BYTES = 200_000_000;

/** Above sharp's default of 80, so a photo does not visibly degrade on upload. */
const JPEG_QUALITY = 90;

type RefusalReason = Extract<ReencodeResult, { ok: false }>["reason"];

/** The upload failure each refusal shows: the same two a file refused by the first check shows. */
export const REENCODE_ERRORS: Readonly<Record<RefusalReason, ImageFileError>> = {
  undecodable: "unsupported-type",
  "too-many-pixels": "unsupported-type",
  "output-too-large": "too-large",
};

/** Applies the EXIF orientation and re-encodes in the same format, keeping no metadata. */
export async function reencodeImage(file: File, type: ImageType): Promise<ReencodeResult> {
  const bytes = await file.arrayBuffer();
  const input = Buffer.from(bytes);
  try {
    // The header only: no pixel is decoded before the size is known.
    const { width, height, channels, depth } = await sharp(input, { limitInputPixels: false }).metadata();
    const pixels = width * height;
    // PNG and JPEG samples are one byte or two.
    const bytesPerSample = depth === "uchar" ? 1 : 2;
    const decodedBytes = pixels * channels * bytesPerSample;
    if (pixels > MAX_INPUT_PIXELS || decodedBytes > MAX_DECODED_BYTES) return { ok: false, reason: "too-many-pixels" };

    // sharp writes no metadata unless asked to, and its default `failOn` refuses damaged pixel data.
    const upright = sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).autoOrient();
    const encoder = type === "png" ? upright.png() : upright.jpeg({ quality: JPEG_QUALITY });
    const body = await encoder.toBuffer();

    if (body.byteLength > IMAGE_MAX_BYTES) return { ok: false, reason: "output-too-large" };
    return { ok: true, body };
  } catch {
    return { ok: false, reason: "undecodable" };
  }
}
