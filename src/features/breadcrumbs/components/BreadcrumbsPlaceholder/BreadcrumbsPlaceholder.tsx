/** The trail's loading state: an empty row of the trail's height, hidden from assistive technology (NFR-4). */
export function BreadcrumbsPlaceholder() {
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-measure-text px-page-x pt-stack">
      <div className="h-5" />
    </div>
  );
}
