"use client";

import { useSyncExternalStore } from "react";

import type { Theme } from "@/shared/config/theme";

import { readThemeInEffect, subscribeToTheme } from "./theme-in-effect";

// The server knows neither the reader's choice nor their device.
function getServerSnapshot(): null {
  return null;
}

/** The theme in effect, live; `null` on the server and while hydrating. */
export function useThemeInEffect(): Theme | null {
  return useSyncExternalStore(subscribeToTheme, readThemeInEffect, getServerSnapshot);
}
