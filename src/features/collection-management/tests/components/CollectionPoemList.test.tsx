import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CollectionPoemList } from "../../components/CollectionPoemList/CollectionPoemList";

describe("CollectionPoemList", () => {
  // implements FR-2 of add-poems-to-collections
  it("shows the «Произведения» heading and under it the list it is given", () => {
    render(
      <CollectionPoemList hasPoems>
        <p>list</p>
      </CollectionPoemList>,
    );

    const section = screen.getByRole("region", { name: "Произведения" });
    const heading = screen.getByRole("heading", { level: 2, name: "Произведения" });
    expect([...section.children]).toEqual([heading, screen.getByText("list")]);
  });

  // implements FR-6 of collapsible-collections-and-polish: the page's gap must not open around an empty wrapper
  it("has no heading, no section role and no content for a collection with no poems, and hides its empty wrapper", () => {
    const { container } = render(<CollectionPoemList hasPoems={false}>{null}</CollectionPoemList>);

    expect(screen.queryByRole("region")).toBeNull();
    const wrapper = container.firstElementChild;
    expect(wrapper).toBeEmptyDOMElement();
    expect(wrapper).toHaveClass("empty:hidden");
    expect(wrapper).not.toHaveAttribute("aria-labelledby");
  });

  // implements FR-6 of collapsible-collections-and-polish: the list keeps its state, so its alert can still come up
  it("keeps the given list mounted when the last poem goes", () => {
    const { rerender } = render(
      <CollectionPoemList hasPoems>
        <p>list</p>
      </CollectionPoemList>,
    );
    const list = screen.getByText("list");

    rerender(
      <CollectionPoemList hasPoems={false}>
        <p>list</p>
      </CollectionPoemList>,
    );

    expect(screen.getByText("list")).toBe(list);
    expect(screen.queryByRole("heading")).toBeNull();
  });
});
