import { ADMIN_PATH } from "@/shared/config/account-paths";

import type { AnalyticsEvent } from "./analytics.types";

/** `null` for an address that is not an absolute URL. */
function readUrl(address: string): URL | null {
  try {
    return new URL(address);
  } catch {
    return null;
  }
}

function isAdminPath(path: string): boolean {
  return path === ADMIN_PATH || path.startsWith(`${ADMIN_PATH}/`);
}

/** The event with its address cut down to origin and path, or `null` when it must not be sent. */
export function redactAnalyticsEvent(event: AnalyticsEvent): AnalyticsEvent | null {
  const url = readUrl(event.url);
  if (!url || isAdminPath(url.pathname)) return null;

  return { ...event, url: `${url.origin}${url.pathname}` };
}
