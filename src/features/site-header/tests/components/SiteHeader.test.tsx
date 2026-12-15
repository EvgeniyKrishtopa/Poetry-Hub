import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { siteConfig } from "@/shared/config/site";

import { SiteHeader } from "../../components/SiteHeader/SiteHeader";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

describe("SiteHeader", () => {
  // implements NFR-1 of responsive-header-and-layout-polish
  it("puts the home link before the menu button and the items in the one nav", () => {
    render(
      <SiteHeader>
        <a href="#item">Item</a>
      </SiteHeader>,
    );

    const header = screen.getByRole("banner");
    const home = screen.getByRole("link", { name: new RegExp(siteConfig.name) });
    expect(home).toHaveAttribute("href", "/");
    expect(header.querySelectorAll("nav")).toHaveLength(1);
    expect(screen.getByRole("navigation")).toContainElement(screen.getByRole("link", { name: "Item" }));
    expect(screen.getByRole("navigation")).not.toContainElement(home);
  });

  // implements FR-1 of vintage-design-upgrade and FR-10 of ui-polish-and-theme-switcher (visual-identity)
  // implements NFR-1 of web-vitals-and-search-visibility: neither logo image is lazy
  it("names the home link from two eager logo images, one per theme", () => {
    render(<SiteHeader>{null}</SiteHeader>);

    const link = screen.getByRole("link", { name: new RegExp(siteConfig.name) });
    const images = screen.getAllByRole("img", { name: siteConfig.name });
    expect(link).toHaveAttribute("href", "/");
    expect(images.map((image) => image.getAttribute("src"))).toEqual(["/logo-light.svg", "/logo-dark.svg"]);
    for (const image of images) {
      expect(link).toContainElement(image);
      expect(image).not.toHaveAttribute("loading", "lazy");
      expect(image).toHaveAttribute("loading", "eager");
    }
  });

  // implements FR-8 of ui-polish-and-theme-switcher
  it("puts the setting after the items, inside the one nav", () => {
    render(
      <SiteHeader settings={<button type="button">Setting</button>}>
        <a href="#item">Item</a>
      </SiteHeader>,
    );

    const navigation = screen.getByRole("navigation");
    const setting = screen.getByRole("button", { name: "Setting" });
    expect(navigation.lastElementChild).toContainElement(setting);
    expect(navigation.firstElementChild).toBe(screen.getByRole("link", { name: "Item" }));
  });

  // implements FR-8 of ui-polish-and-theme-switcher
  it("leaves no settings row, and so no line, without a setting", () => {
    render(
      <SiteHeader>
        <a href="#item">Item</a>
      </SiteHeader>,
    );

    const navigation = screen.getByRole("navigation");
    expect(navigation.children).toHaveLength(1);
  });
});
