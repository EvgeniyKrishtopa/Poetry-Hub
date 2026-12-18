import { render } from "@testing-library/react";
import { Analytics } from "@vercel/analytics/next";
import { describe, expect, it, vi } from "vitest";

import { SiteAnalytics } from "../../components/SiteAnalytics/SiteAnalytics";
import { redactAnalyticsEvent } from "../../model/redact-analytics-event";

vi.mock("@vercel/analytics/next", () => ({ Analytics: vi.fn(() => null) }));

describe("SiteAnalytics", () => {
  // implements FR-1, FR-2 of add-web-analytics
  // implements FR-8 of add-web-analytics: the proxy skips only these, not the per-build path the platform would pass
  it("renders the counter with the address redaction and the fixed report path, and nothing else", () => {
    render(<SiteAnalytics />);

    const props = vi.mocked(Analytics).mock.calls[0]?.[0];
    // The exact set: a script address, for one, would replace the debug script that logs in development.
    expect(props).toEqual({
      beforeSend: redactAnalyticsEvent,
      viewEndpoint: "/_vercel/insights/view",
      eventEndpoint: "/_vercel/insights/event",
    });
  });
});
