import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CollectionPoemList } from "../../components/CollectionPoemList/CollectionPoemList";

describe("CollectionPoemList", () => {
  // implements FR-5 of vintage-design-upgrade (interaction-styling)
  it("turns the poem title links of an own collection red on hover and on keyboard focus", () => {
    render(<CollectionPoemList poems={[{ id: "50000000-0000-4000-8000-000000000001", title: "Осенний сад" }]} />);

    expect(screen.getByRole("link", { name: "Осенний сад" })).toHaveClass(
      "hover:text-title-hover",
      "focus-visible:text-title-hover",
      "transition-colors",
    );
  });
});
