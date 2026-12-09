import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BoardRow } from "../../components/BoardRow/BoardRow";

describe("BoardRow", () => {
  // implements FR-4 of vintage-design-upgrade (visual-identity)
  it.each(["poem", "collection"] as const)("draws a %s title link in the display face", (variant) => {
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

    expect(screen.getByRole("link", { name: "Весна" })).toHaveClass("font-display");
  });
});
