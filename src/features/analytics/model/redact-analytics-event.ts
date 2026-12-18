import type { AnalyticsEvent } from "./analytics.types";

/** The event with its address cut down to origin and path, or `null` when it must not be sent. */
export function redactAnalyticsEvent(event: AnalyticsEvent): AnalyticsEvent | null {
  void event;
  throw new Error("not implemented");
}
