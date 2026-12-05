import type { HomeSectionProps } from "./HomeSection.types";

/**
 * One band of the home page: the section rhythm above and below, and the content in the page column. A surface
 * band carries a top line, so two surface bands in a row (the authors section absent) stay apart while keeping
 * their padding.
 */
export function HomeSection({ tone = "plain", spacing = "block", children }: HomeSectionProps) {
  const toneClasses = tone === "surface" ? "border-t border-border bg-surface" : "";
  const gapClass = spacing === "block" ? "gap-block" : "gap-stack";

  return (
    <section className={`${toneClasses} py-(--section-y)`}>
      <div className={`mx-auto flex w-full max-w-measure-text flex-col px-page-x ${gapClass}`}>{children}</div>
    </section>
  );
}
