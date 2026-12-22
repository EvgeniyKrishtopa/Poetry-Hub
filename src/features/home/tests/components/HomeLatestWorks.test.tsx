import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HomeLatestWorks } from "../../components/HomeLatestWorks/HomeLatestWorks";
import { SECTION_HEADINGS } from "../../model/home-messages";
import type { LatestWork } from "../../model/home-section.types";

function work(index: number): LatestWork {
  return { id: `poem-${index}`, title: `Стихотворение ${index}`, authorName: `Автор ${index}`, href: `/authors/a${index}/poems/p${index}` };
}

describe("HomeLatestWorks", () => {
  // implements FR-8 of responsive-header-and-layout-polish
  it("keeps the small gap under its heading", () => {
    render(<HomeLatestWorks result={{ ok: true, items: [work(1)] }} />);

    const column = screen.getByRole("heading", { level: 2 }).parentElement;
    expect(column).toHaveClass("gap-stack");
  });

  // implements FR-5 of home-page-sections
  it("lists the rows in the given order with the title as the link and the author's name beside it", () => {
    render(<HomeLatestWorks result={{ ok: true, items: [work(1), work(2), work(3)] }} />);

    expect(screen.getByRole("heading", { level: 2, name: SECTION_HEADINGS.latestWorks })).toBeInTheDocument();
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(["Стихотворение 1", "Стихотворение 2", "Стихотворение 3"]);
    expect(links[0]).toHaveAttribute("href", "/authors/a1/poems/p1");
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("Автор 1");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  // implements FR-4, NFR-1 of long-title-overflow
  it("caps the title on an inner element, not on the shifting link, and the author's name at two lines", () => {
    const longTitle = "Очень длинное название стихотворения ".repeat(2).trim();
    const longAuthor = "Имя автора, которое тоже не помещается в строку ".repeat(2).trim();
    render(<HomeLatestWorks result={{ ok: true, items: [{ ...work(1), title: longTitle, authorName: longAuthor }] }} />);

    const link = screen.getByRole("link", { name: longTitle });
    expect(link).not.toHaveClass("line-clamp-2");
    expect(screen.getByText(longTitle)).toHaveClass("line-clamp-2");
    expect(link).toContainElement(screen.getByText(longTitle));
    expect(screen.getByText(longAuthor)).toHaveClass("line-clamp-2");
  });

  // implements FR-5 of home-page-sections
  it("renders nothing, heading included, when there is no poem", () => {
    const { container } = render(<HomeLatestWorks result={{ ok: true, items: [] }} />);

    expect(container).toBeEmptyDOMElement();
  });

  // implements FR-7 of home-page-sections
  it("renders nothing for a failed result", () => {
    const { container } = render(<HomeLatestWorks result={{ ok: false }} />);

    expect(container).toBeEmptyDOMElement();
  });

  // implements FR-5 of home-page-sections
  it("has no «Все публикации» link and no cover", () => {
    const { container } = render(<HomeLatestWorks result={{ ok: true, items: [work(1)] }} />);

    expect(screen.queryByRole("link", { name: /Все публикации/ })).toBeNull();
    expect(container.querySelector("img")).toBeNull();
  });
});
