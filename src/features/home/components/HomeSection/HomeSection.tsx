import styles from "./HomeSection.module.css";
import type { HomeSectionProps } from "./HomeSection.types";

/**
 * One band of the home page: the section rhythm above and below, and the content in the page column. Its
 * background comes from its place among the sections, so no section chooses its own.
 */
export function HomeSection({ spacing = "block", children }: HomeSectionProps) {
  const gapClass = spacing === "block" ? "gap-block" : "gap-stack";

  return (
    <section className={`${styles.band} py-(--section-y)`}>
      <div className={`mx-auto flex w-full max-w-measure-text flex-col px-page-x ${gapClass}`}>{children}</div>
    </section>
  );
}
