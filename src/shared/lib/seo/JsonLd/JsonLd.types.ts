import type { JsonLdNode } from "../json-ld.types";

export interface JsonLdProps {
  /** One schema.org node; the component adds `@context`. */
  readonly data: JsonLdNode;
}
