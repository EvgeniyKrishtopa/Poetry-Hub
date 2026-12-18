"use client";

import { Analytics } from "@vercel/analytics/next";

import { redactAnalyticsEvent } from "../../model/redact-analytics-event";

/** The page-view counter of the whole site. A client component, because `beforeSend` is a function. */
export function SiteAnalytics() {
  return <Analytics beforeSend={redactAnalyticsEvent} />;
}
