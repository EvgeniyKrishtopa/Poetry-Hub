import { render } from "@testing-library/react";
import { Analytics } from "@vercel/analytics/next";
import { describe, expect, it, vi } from "vitest";

import { SiteAnalytics } from "../../components/SiteAnalytics/SiteAnalytics";
import { redactAnalyticsEvent } from "../../model/redact-analytics-event";

vi.mock("@vercel/analytics/next", () => ({ Analytics: vi.fn(() => null) }));

describe("SiteAnalytics", () => {
  // implements FR-1, FR-2 of add-web-analytics
  it("renders the page-view counter with the address redaction applied to every report", () => {
    render(<SiteAnalytics />);

    const props = vi.mocked(Analytics).mock.calls[0]?.[0];
    expect(props).toMatchObject({ beforeSend: redactAnalyticsEvent });
  });

  // implements FR-8 of add-web-analytics: the proxy skips only these, not the per-build path the platform would pass
  it("sends the reports to the platform's fixed path and leaves the script address to the package", () => {
    render(<SiteAnalytics />);

    const props = vi.mocked(Analytics).mock.calls[0]?.[0];
    expect(props).toMatchObject({
      viewEndpoint: "/_vercel/insights/view",
      eventEndpoint: "/_vercel/insights/event",
    });
    // A set script address would replace the debug script that logs in development.
    expect(props).not.toHaveProperty("scriptSrc");
  });
});
