import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { waitForSlide } from "../../components/CookieConsentPanel/wait-for-slide";

const SLIDE_MS = 300;

function panelWithTransition(duration: string): HTMLElement {
  const panel = document.createElement("section");
  panel.style.transitionDuration = duration;
  // Like in a browser, an element outside the document has no computed style.
  document.body.append(panel);
  return panel;
}

// implements FR-4 of ui-polish-and-theme-switcher
describe("waitForSlide", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  it("resolves only once the panel's transition duration has passed", async () => {
    const settled = vi.fn();
    void waitForSlide(panelWithTransition("0.3s")).then(settled);

    await vi.advanceTimersByTimeAsync(SLIDE_MS - 1);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toHaveBeenCalledOnce();
  });

  // implements NFR-1 of ui-polish-and-theme-switcher: reduced motion leaves the panel no transition
  it.each([["0s"], [""]])("adds no wait for a transition duration of %j", async (duration) => {
    const settled = vi.fn();
    void waitForSlide(panelWithTransition(duration)).then(settled);

    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toHaveBeenCalledOnce();
  });
});
