import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HomeSection } from "../../components/HomeSection/HomeSection";

function renderSection(props: Partial<Parameters<typeof HomeSection>[0]> = {}) {
  render(
    <HomeSection {...props}>
      <p>Content</p>
    </HomeSection>,
  );
  const section = screen.getByText("Content").closest("section");
  const column = screen.getByText("Content").parentElement;
  return { section, column };
}

describe("HomeSection", () => {
  // implements NFR-4 of home-page-sections
  // implements FR-6 of responsive-header-and-layout-polish
  it("is a band in the page column that sets no background of its own", () => {
    const { section, column } = renderSection();

    expect(section).toHaveClass("band", "py-(--section-y)");
    expect(section).not.toHaveClass("bg-surface");
    expect(section).not.toHaveClass("border-t");
    expect(column).toHaveClass("max-w-measure-text", "px-page-x", "gap-block");
  });

  // implements NFR-4 of home-page-sections
  it("keeps the same column with the smaller gap above running text", () => {
    const { column } = renderSection({ spacing: "stack" });

    expect(column).toHaveClass("max-w-measure-text", "gap-stack");
    expect(column).not.toHaveClass("gap-block");
  });
});
