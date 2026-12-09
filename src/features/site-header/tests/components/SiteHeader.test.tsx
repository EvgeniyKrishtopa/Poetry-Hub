import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { siteConfig } from "@/shared/config/site";

import { SiteHeader } from "../../components/SiteHeader/SiteHeader";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const DARK_SCHEME_MEDIA = "(prefers-color-scheme: dark)";

describe("SiteHeader", () => {
  // implements NFR-1 of responsive-header-and-layout-polish
  it("puts the home link before the menu button and the items in the one nav", () => {
    render(
      <SiteHeader>
        <a href="#item">Item</a>
      </SiteHeader>,
    );

    const header = screen.getByRole("banner");
    expect(screen.getByRole("link", { name: siteConfig.name })).toHaveAttribute("href", "/");
    expect(header.querySelectorAll("nav")).toHaveLength(1);
    expect(screen.getByRole("navigation")).toContainElement(screen.getByRole("link", { name: "Item" }));
    expect(screen.getByRole("navigation")).not.toContainElement(screen.getByRole("link", { name: siteConfig.name }));
  });

  // implements FR-1 of vintage-design-upgrade (visual-identity)
  it("names the home link from the logo image and shows the light file with a dark source", () => {
    render(<SiteHeader>{null}</SiteHeader>);

    const link = screen.getByRole("link", { name: siteConfig.name });
    const image = screen.getByRole("img", { name: siteConfig.name });
    expect(link).toHaveAttribute("href", "/");
    expect(link).toContainElement(image);
    expect(image).toHaveAttribute("src", "/logo-light.svg");

    const picture = image.closest("picture");
    expect(picture).not.toBeNull();
    const source = picture?.querySelector("source");
    expect(source).toHaveAttribute("media", DARK_SCHEME_MEDIA);
    expect(source).toHaveAttribute("srcset", "/logo-dark.svg");
  });
});
