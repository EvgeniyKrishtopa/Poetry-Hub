/** What the redaction needs from a report: the shape of the analytics package's `beforeSend` event. */
export interface AnalyticsEvent {
  readonly type: "pageview" | "event";
  readonly url: string;
}
