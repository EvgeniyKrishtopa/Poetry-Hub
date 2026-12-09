import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CollectionPoemList } from "../../components/CollectionPoemList/CollectionPoemList";

describe("CollectionPoemList", () => {
  // implements FR-4 of vintage-design-upgrade (visual-identity)
  it("draws the poem title links of a collection page in the display face", () => {
    render(
      <CollectionPoemList
        poems={[
          { id: "50000000-0000-4000-8000-000000000002", title: "Ночной вокзал" },
          { id: "50000000-0000-4000-8000-000000000001", title: "Осенний сад" },
        ]}
      />,
    );

    for (const link of screen.getAllByRole("link")) expect(link).toHaveClass("font-display");
  });
});
