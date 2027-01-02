import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BoardRow } from "../../components/BoardRow/BoardRow";

function renderRow(variant: "collection" | "poem" | "flatPoem") {
  render(
    <BoardRow
      variant={variant}
      itemId="item-1"
      title="Весна"
      href="/account/poems/item-1"
      handleLabel="Переместить"
      isLifted={false}
      handleDisabled={false}
      activatorRef={() => {}}
      attributes={{
        role: "button",
        tabIndex: 0,
        "aria-disabled": false,
        "aria-pressed": undefined,
        "aria-roledescription": "sortable",
        "aria-describedby": "description",
      }}
      listeners={undefined}
    />,
  );
  return screen.getByRole("link", { name: "Весна" });
}

describe("BoardRow", () => {
  // implements FR-4 of vintage-design-upgrade (visual-identity)
  it.each(["poem", "flatPoem"] as const)("draws a poem's title link in the display face: %s", (variant) => {
    const title = renderRow(variant);

    expect(title).toHaveClass("font-display");
    expect(title).not.toHaveClass("font-bold");
  });

  // implements FR-5 of collapsible-collections-and-polish
  it("draws a collection's title link bold, in the text face", () => {
    const title = renderRow("collection");

    expect(title).toHaveClass("font-bold", "text-lg");
    expect(title).not.toHaveClass("font-display");
  });
});
