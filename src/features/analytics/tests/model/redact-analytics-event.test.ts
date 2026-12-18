import { describe, expect, it } from "vitest";

import { redactAnalyticsEvent } from "../../model/redact-analytics-event";

const ORIGIN = "https://example.test";

function pageView(url: string) {
  return { type: "pageview", url } as const;
}

describe("redactAnalyticsEvent", () => {
  // implements FR-2 of add-web-analytics
  it.each([
    ["/login?error=x#access_token=y", "/login"],
    ["/login?error=x", "/login"],
    ["/about#team", "/about"],
    ["/poems/some-poem", "/poems/some-poem"],
    ["/", "/"],
  ])("sends %s as %s", (address, path) => {
    const sent = redactAnalyticsEvent(pageView(`${ORIGIN}${address}`));

    expect(sent).toEqual(pageView(`${ORIGIN}${path}`));
  });

  // implements FR-2 of add-web-analytics
  it.each(["", "not a url", "/login?error=x"])("drops a report whose address cannot be read: '%s'", (url) => {
    expect(redactAnalyticsEvent(pageView(url))).toBeNull();
  });

  // implements FR-3 of add-web-analytics
  it.each(["/admin", "/admin/", "/admin/users?page=2", "/admin/verify"])("drops %s", (path) => {
    expect(redactAnalyticsEvent(pageView(`${ORIGIN}${path}`))).toBeNull();
  });

  // implements FR-3 of add-web-analytics
  it("keeps a page whose path only starts with the same letters as the admin section", () => {
    const address = `${ORIGIN}/administration`;

    expect(redactAnalyticsEvent(pageView(address))).toEqual(pageView(address));
  });
});
