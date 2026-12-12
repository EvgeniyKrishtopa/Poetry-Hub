import { vi } from "vitest";

import { DARK_SCHEME_QUERY } from "../model/theme.constants";

/**
 * jsdom has no `matchMedia`: a device whose colour scheme a test can turn. Undo with `vi.unstubAllGlobals()`.
 */
export function fakeDarkScheme(initiallyDark: boolean) {
  const listeners = new Set<() => void>();
  let dark = initiallyDark;
  function matchMedia(media: string) {
    return {
      get matches() {
        return media === DARK_SCHEME_QUERY && dark;
      },
      addEventListener: (_type: "change", listener: () => void) => listeners.add(listener),
      removeEventListener: (_type: "change", listener: () => void) => listeners.delete(listener),
    };
  }
  vi.stubGlobal("matchMedia", matchMedia);

  return {
    turn(nextDark: boolean): void {
      dark = nextDark;
      listeners.forEach((listener) => listener());
    },
    listenerCount: () => listeners.size,
  };
}
