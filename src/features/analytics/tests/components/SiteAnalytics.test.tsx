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
    expect(props).toEqual({ beforeSend: redactAnalyticsEvent });
  });
});
