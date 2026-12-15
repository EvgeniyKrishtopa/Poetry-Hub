import "server-only";

/** Any value a JSON-LD property can hold. */
type JsonLdValue = string | number | boolean | null | JsonLdNode | readonly JsonLdValue[];

/**
 * One schema.org node, without `@context` (`JsonLd` adds it). A property set to `undefined` is left out of the
 * output, so a builder can write an optional property without a branch.
 */
export interface JsonLdNode {
  readonly [property: string]: JsonLdValue | undefined;
}
