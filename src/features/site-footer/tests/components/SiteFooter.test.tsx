import { render, screen, within } from "@testing-library/react";
import { cacheLife } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SiteFooter } from "../../components/SiteFooter/SiteFooter";
import { FOOTER_LINK_CLASS } from "../../model/site-footer.constants";

const NAV_NAME = "Информация о проекте";

const CONTACT_STUB_LABEL = "Contact stub";

// The real dialog has its own tests; this stand-in shows which class the footer hands it.
vi.mock("@/features/contact", () => ({
  ContactDialog: ({ triggerClassName }: { readonly triggerClassName: string }) => (
    <button type="button" className={triggerClassName}>
      {CONTACT_STUB_LABEL}
    </button>
  ),
}));

const SETTINGS_STUB_LABEL = "Cookie settings stub";

// Like the real button, the stand-in brings its own list item.
vi.mock("@/features/cookie-consent", () => ({
  CookieSettingsButton: ({ triggerClassName }: { readonly triggerClassName: string }) => (
    <li>
      <button type="button" className={triggerClassName}>
        {SETTINGS_STUB_LABEL}
      </button>
    </li>
  ),
}));

async function renderFooterAt(isoDate: string) {
  vi.setSystemTime(new Date(isoDate));
  render(await SiteFooter());
}

describe("SiteFooter", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // implements FR-2 of add-site-footer
  it("shows only the founding year while it is still the founding year", async () => {
    await renderFooterAt("2026-10-20T12:00:00Z");

    expect(screen.getByRole("contentinfo")).toHaveTextContent("© 2026 Поэтический Хаб");
  });

  // implements FR-2 of add-site-footer
  it("switches to the founding-to-current range on 1 January (UTC)", async () => {
    await renderFooterAt("2027-01-01T00:00:00Z");

    expect(screen.getByRole("contentinfo")).toHaveTextContent("© 2026–2027 Поэтический Хаб");
  });

  // implements FR-2 of add-site-footer
  it("keeps the range growing in later years", async () => {
    await renderFooterAt("2030-06-15T12:00:00Z");

    expect(screen.getByRole("contentinfo")).toHaveTextContent("© 2026–2030 Поэтический Хаб");
  });

  // A shorter profile would make the footer a short-lived cache in every page's shell (design D2, NFR-3).
  it("caches the footer with the days profile", async () => {
    await renderFooterAt("2026-10-20T12:00:00Z");

    expect(cacheLife).toHaveBeenCalledWith("days");
  });

  // implements FR-3 of add-site-footer
  // implements FR-1, FR-12 of add-contact-form
  // implements FR-3, FR-4 of add-cookie-consent
  it("lists the about and privacy links in order, then the contact and cookie settings buttons, all with the shared link class", async () => {
    await renderFooterAt("2026-10-20T12:00:00Z");

    const nav = screen.getByRole("navigation", { name: NAV_NAME });
    const links = within(nav).getAllByRole("link");

    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["О проекте", "/about"],
      ["Политика конфиденциальности", "/privacy"],
    ]);
    for (const link of links) expect(link).toHaveClass(...FOOTER_LINK_CLASS.split(" "));

    const items = within(nav).getAllByRole("listitem");
    const buttons = within(nav).getAllByRole("button");
    expect(items).toHaveLength(links.length + buttons.length);
    expect(buttons.map((button) => button.textContent)).toEqual([CONTACT_STUB_LABEL, SETTINGS_STUB_LABEL]);
    expect(items.slice(links.length).map((item) => item.textContent)).toEqual([CONTACT_STUB_LABEL, SETTINGS_STUB_LABEL]);
    for (const button of buttons) expect(button).toHaveClass(...FOOTER_LINK_CLASS.split(" "));
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it("lays the items out in one column, then two columns with 16 px rows, then one row", async () => {
    await renderFooterAt("2026-10-20T12:00:00Z");

    const nav = screen.getByRole("navigation", { name: NAV_NAME });
    const list = within(nav).getByRole("list");

    expect(list).toHaveClass("flex", "flex-col", "items-start", "gap-y-2");
    expect(list).toHaveClass(
      "min-[26.25em]:grid",
      "min-[26.25em]:grid-cols-[repeat(2,max-content)]",
      "min-[26.25em]:gap-y-4",
      "gap-x-4",
    );
    expect(list).toHaveClass(
      "min-[56.25em]:flex",
      "min-[56.25em]:flex-row",
      "min-[56.25em]:flex-wrap",
      "min-[56.25em]:justify-end",
      "min-[56.25em]:gap-y-2",
    );
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it("lets the navigation drop under the notice when they do not fit, only below the one-row footer", async () => {
    await renderFooterAt("2027-01-01T00:00:00Z");

    const row = screen.getByRole("navigation", { name: NAV_NAME }).parentElement;

    expect(row).toHaveClass("min-[600px]:max-[56.25em]:flex-wrap", "min-[600px]:justify-between");
  });

  // implements FR-12 of add-contact-form
  it("renders no link to /contact", async () => {
    await renderFooterAt("2026-10-20T12:00:00Z");

    expect(screen.getByRole("contentinfo").querySelector('[href="/contact"]')).toBeNull();
  });

  // implements NFR-1 of add-site-footer
  it("exposes a contentinfo landmark holding the named navigation", async () => {
    await renderFooterAt("2026-10-20T12:00:00Z");

    const footer = screen.getByRole("contentinfo");

    expect(within(footer).getByRole("navigation", { name: NAV_NAME })).toBeInTheDocument();
  });
});
