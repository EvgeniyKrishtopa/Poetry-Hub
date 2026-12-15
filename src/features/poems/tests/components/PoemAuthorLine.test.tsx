import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PoemAuthorLine } from "../../components/PoemAuthorLine/PoemAuthorLine";

describe("PoemAuthorLine", () => {
  // implements FR-4 of web-vitals-and-search-visibility
  it("is a link to the author's page named by the author's name", () => {
    render(<PoemAuthorLine name="Anna Akhmatova" href="/authors/a" />);

    expect(screen.getByRole("link", { name: "Anna Akhmatova" })).toHaveAttribute("href", "/authors/a");
  });

  // implements FR-4 of web-vitals-and-search-visibility: the mockup's type values (ui-plan.md); the colours, hover
  // and focus live in the CSS Module, checked by PoemAuthorLine.styles.test.ts
  it("takes the mockup's display face and size, and wraps a long name anywhere", () => {
    render(<PoemAuthorLine name="Anna" href="/authors/a" />);

    expect(screen.getByRole("link")).toHaveClass("font-display", "text-xl", "[overflow-wrap:anywhere]");
  });
});
