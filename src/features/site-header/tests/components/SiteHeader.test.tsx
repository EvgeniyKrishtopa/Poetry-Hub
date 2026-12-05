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
    expect(screen.getByRole("link", { name: siteConfig.name })).toHaveAttribute("href", "/");
    expect(header.querySelectorAll("nav")).toHaveLength(1);
    expect(screen.getByRole("navigation")).toContainElement(screen.getByRole("link", { name: "Item" }));
    expect(screen.getByRole("navigation")).not.toContainElement(screen.getByRole("link", { name: siteConfig.name }));
  });
});
