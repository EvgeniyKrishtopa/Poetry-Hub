import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { WorkBoard } from "../../components/WorkBoard/WorkBoard";
import { WorkBoardSkeleton } from "../../components/WorkBoardSkeleton/WorkBoardSkeleton";

vi.mock("../../components/WorkBoardContent/WorkBoardContent", () => ({
  WorkBoardContent: () => <p>board content</p>,
}));

describe("WorkBoard", () => {
  // implements FR-9 of drag-and-drop-ordering
  it("renders the content inside its Suspense boundary", () => {
    render(<WorkBoard />);

    expect(screen.getByText("board content")).toBeInTheDocument();
  });
});

describe("WorkBoardSkeleton", () => {
  // implements FR-9 of drag-and-drop-ordering
  it("says it is loading to a screen reader and hides the placeholder rows", () => {
    const { container } = render(<WorkBoardSkeleton />);

    expect(screen.getByRole("status")).toHaveTextContent("Загрузка…");
    expect(container.querySelectorAll("[data-skeleton]").length).toBeGreaterThan(0);
    expect(container.querySelector('[aria-hidden="true"]')).toContainElement(container.querySelector("[data-skeleton]"));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  // implements FR-4 of collapsible-collections-and-polish
  it("stands for closed collections: each a handle, a title, a count and a round button, and no nested list", () => {
    const { container } = render(<WorkBoardSkeleton />);

    const rows = [...container.querySelectorAll(".collection > .collection")];
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(row.querySelectorAll("[data-skeleton]")).toHaveLength(4);
      expect(row.querySelector(".count [data-skeleton]")).toBeInTheDocument();
      expect(row.lastElementChild).toHaveClass("rounded-full");
      expect(row.nextElementSibling).toBeNull();
    }
  });
});
