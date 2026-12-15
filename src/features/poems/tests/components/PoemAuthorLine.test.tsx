import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PoemAuthorLine } from "../../components/PoemAuthorLine/PoemAuthorLine";

describe("PoemAuthorLine", () => {
  // implements FR-4 of web-vitals-and-search-visibility
  it("is a link to the author's page named by the author's name", () => {
    render(<PoemAuthorLine name="Anna Akhmatova" href="/authors/a" />);

    expect(screen.getByRole("link", { name: "Anna Akhmatova" })).toHaveAttribute("href", "/authors/a");
  });

  // implements FR-4 of web-vitals-and-search-visibility: the mockup's values (ui-plan.md)
  it("takes the mockup's face, colours and wrapping, with no underline until hover", () => {
    render(<PoemAuthorLine name="Anna" href="/authors/a" />);

    const link = screen.getByRole("link");
    expect(link).toHaveClass("font-display", "text-xl", "text-accent", "[overflow-wrap:anywhere]");
    expect(link).toHaveClass("hover:text-title-hover", "hover:underline", "hover:underline-offset-4");
    expect(link).not.toHaveClass("underline");
  });

  // implements FR-4 of web-vitals-and-search-visibility
  it("keeps the accent colour on keyboard focus and marks it with a 2 px outline", () => {
    render(<PoemAuthorLine name="Anna" href="/authors/a" />);

    const link = screen.getByRole("link");
    expect(link).toHaveClass("focus-visible:outline-2", "focus-visible:outline-accent");
    expect(link).not.toHaveClass("focus-visible:text-title-hover");
  });

  // implements FR-4 of web-vitals-and-search-visibility
  it("drops the colour transition under reduced motion", () => {
    render(<PoemAuthorLine name="Anna" href="/authors/a" />);

    expect(screen.getByRole("link")).toHaveClass("transition-colors", "motion-reduce:transition-none");
  });
});
