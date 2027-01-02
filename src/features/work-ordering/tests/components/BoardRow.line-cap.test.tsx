import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BoardRow } from "../../components/BoardRow/BoardRow";

const LONG_TITLE = "Очень длинное название стихотворения ".repeat(3).trim();

describe("BoardRow", () => {
  // implements FR-5, NFR-1 of long-title-overflow
  it.each(["poem", "flatPoem", "collection"] as const)(
    "caps a %s title at two lines while the link name holds the whole title",
    (variant) => {
      render(
        <BoardRow
          variant={variant}
          itemId="item-1"
          title={LONG_TITLE}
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

      expect(screen.getByRole("link", { name: LONG_TITLE })).toHaveClass("line-clamp-2");
    },
  );
});
