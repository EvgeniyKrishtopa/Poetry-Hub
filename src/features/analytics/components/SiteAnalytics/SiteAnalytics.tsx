"use client";

import { Analytics } from "@vercel/analytics/next";

import { ANALYTICS_ENDPOINTS } from "../../model/analytics.constants";
import { redactAnalyticsEvent } from "../../model/redact-analytics-event";

/**
 * The page-view counter of the whole site. A client component, because `beforeSend` is a function.
 * implements NFR-1 of add-web-analytics: the tool sets no cookie and writes nothing to browser storage.
 */
export function SiteAnalytics() {
  return <Analytics {...ANALYTICS_ENDPOINTS} beforeSend={redactAnalyticsEvent} />;
}
