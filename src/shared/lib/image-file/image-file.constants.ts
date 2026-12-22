import type { ImageType } from "./image-file.types";

/**
 * The upload limit in megabytes, the number the size messages show. With the rest of its request, the largest
 * allowed file fits the host's 4.5 MB request body limit (deploy-preparation design D1).
 */
export const IMAGE_MAX_MEGABYTES = 4;

const BYTES_PER_MEGABYTE = 1024 * 1024;

/** The largest image a reader may upload: the author photo and the poem illustration, and their re-encoded copy. */
export const IMAGE_MAX_BYTES = IMAGE_MAX_MEGABYTES * BYTES_PER_MEGABYTE;

/**
 * How a sniffed image type is stored: the object's extension (the database path checks allow only
 * `png` and `jpg`) and its content type. Never derived from the browser-supplied `File.type`.
 */
export const IMAGE_FORMATS: Readonly<Record<ImageType, { readonly extension: string; readonly contentType: string }>> = {
  png: { extension: "png", contentType: "image/png" },
  jpeg: { extension: "jpg", contentType: "image/jpeg" },
};
