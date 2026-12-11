const MS_PER_SECOND = 1000;

/**
 * Resolves once the panel's own slide would have finished. The length is the element's computed
 * `transition-duration`, so the CSS stays the one place that says 0.3 s, and reduced motion (no transition) adds
 * no wait.
 */
export function waitForSlide(panel: HTMLElement): Promise<void> {
  const seconds = Number.parseFloat(getComputedStyle(panel).transitionDuration);
  const hasSlide = seconds > 0;
  if (!hasSlide) return Promise.resolve();

  return new Promise((resolve) => {
    setTimeout(resolve, seconds * MS_PER_SECOND);
  });
}
