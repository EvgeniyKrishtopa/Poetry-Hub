import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BreadcrumbsView } from "../../components/BreadcrumbsView/BreadcrumbsView";

describe("BreadcrumbsView", () => {
  // implements FR-4 of vintage-design-upgrade (visual-identity): titles and names in breadcrumbs keep the text face
  it("draws no item in the display face", () => {
    render(
      <BreadcrumbsView
        items={[
          { kind: "link", label: "Главная", href: "/" },
          { kind: "link", label: "Анна Ахматова", href: "/authors/a1" },
          { kind: "current", label: "Ночной вокзал" },
        ]}
      />,
    );

    const nav = screen.getByRole("navigation", { name: "Навигационная цепочка" });

    expect(nav.querySelector(".font-display")).toBeNull();
  });
});
