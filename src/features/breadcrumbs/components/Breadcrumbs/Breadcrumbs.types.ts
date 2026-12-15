export interface BreadcrumbsProps {
  /** The page's URL segments, from its slot page; awaited inside the Suspense boundary. */
  readonly segments: Promise<readonly string[]>;
  /**
   * Also describe a shown trail as a JSON-LD `BreadcrumbList`. Only the slot pages of indexable routes pass it:
   * a page that is signed-in, `noindex` or an auth form carries no structured data.
   */
  readonly withJsonLd?: boolean;
}
