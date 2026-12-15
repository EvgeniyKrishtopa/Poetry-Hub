import "server-only";

export { JsonLd } from "./JsonLd/JsonLd";
export type { JsonLdNode } from "./json-ld.types";
export { FALLBACK_METADATA, buildNoIndexMetadata, buildPageMetadata, toCanonicalUrl } from "./page-metadata";
export { toPlainTextExcerpt } from "./plain-text-excerpt";
export {
  API_PATH,
  AUTH_PATH,
  DEFAULT_SHARE_IMAGE_PATH,
  DESCRIPTION_MAX_LENGTH,
  TITLE_TEMPLATE,
} from "./seo.constants";
export { getSiteUrl } from "./site-url";
