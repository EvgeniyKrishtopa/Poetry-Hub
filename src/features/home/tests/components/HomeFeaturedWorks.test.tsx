import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { HomeFeaturedWorks } from "../../components/HomeFeaturedWorks/HomeFeaturedWorks";
import { WORK_COVER_PLACEHOLDER_PATH } from "../../model/home.constants";
import { SECTION_HEADINGS } from "../../model/home-messages";
import type { FeaturedWork } from "../../model/home-section.types";

const COVER_URL = "http://127.0.0.1:54321/storage/v1/object/public/poem-illustrations/cover.jpg";
// A remote host keeps the optimizer on, which is what emits the `sizes` attribute.
const REMOTE_COVER_URL = "https://abc.supabase.co/storage/v1/object/public/poem-illustrations/cover.jpg";

function work(index: number, coverUrl: string | null = COVER_URL): FeaturedWork {
  return {
    id: `poem-${index}`,
    title: `Стихотворение ${index}`,
    authorName: `Автор ${index}`,
    href: `/authors/a${index}/poems/p${index}`,
    coverUrl,
  };
}

/** An image's source with the optimizer's encoding undone, so the original path can be read in it. */
function sourceOf(image: Element): string {
  const source = image.getAttribute("src") ?? "";
  return decodeURIComponent(source);
}

function renderSection(items: readonly FeaturedWork[]) {
  return render(<HomeFeaturedWorks result={{ ok: true, items }} />);
}

describe("HomeFeaturedWorks", () => {
  // implements FR-2, NFR-5 of home-page-sections
  it("shows four cards in the given order, each a link named title and author, one with the placeholder cover", () => {
    const items = [work(1), work(2), work(3, null), work(4)];
    const { container } = renderSection(items);

    expect(screen.getByRole("heading", { level: 2, name: SECTION_HEADINGS.featuredWorks })).toBeInTheDocument();
    const links = within(screen.getByRole("list")).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("aria-label"))).toEqual([
      "Стихотворение 1, Автор 1",
      "Стихотворение 2, Автор 2",
      "Стихотворение 3, Автор 3",
      "Стихотворение 4, Автор 4",
    ]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual(items.map((item) => item.href));
    expect(container.querySelectorAll("img")).toHaveLength(4);
  });

  // implements FR-4, NFR-1 of long-title-overflow
  it("caps the title and the author's name at two lines while the link name keeps them whole", () => {
    const longTitle = "Очень длинное название стихотворения ".repeat(2).trim();
    const longAuthor = "Имя автора, которое тоже не помещается в строку ".repeat(2).trim();
    renderSection([{ ...work(1), title: longTitle, authorName: longAuthor }]);

    expect(screen.getByText(longTitle)).toHaveClass("line-clamp-2");
    expect(screen.getByText(longAuthor)).toHaveClass("line-clamp-2");
    expect(screen.getByRole("link", { name: `${longTitle}, ${longAuthor}` })).toBeInTheDocument();
  });

  // implements FR-2 of home-page-sections
  it("renders nothing, heading included, for an empty result", () => {
    const { container } = renderSection([]);

    expect(container).toBeEmptyDOMElement();
  });

  // implements FR-7 of home-page-sections
  it("renders nothing for a failed result", () => {
    const { container } = render(<HomeFeaturedWorks result={{ ok: false }} />);

    expect(container).toBeEmptyDOMElement();
  });

  // implements FR-2 of home-page-sections
  it("shows exactly two cards and no empty slot when two are chosen", () => {
    renderSection([work(1), work(2)]);

    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  // implements FR-2 of home-page-sections
  it("has no «Все произведения» link", () => {
    renderSection([work(1)]);

    expect(screen.queryByRole("link", { name: /Все произведения/ })).toBeNull();
  });

  // implements NFR-3, NFR-5 of home-page-sections
  it("gives each cover an empty alt and a sizes hint", () => {
    const { container } = renderSection([work(1, REMOTE_COVER_URL)]);

    const image = container.querySelector("img");
    expect(image).toHaveAttribute("alt", "");
    expect(image).toHaveAttribute("sizes");
  });

  // implements FR-1 of uniform-featured-covers
  it("gives every cover the same card-wide 3:2 box, never taken from the file, and lets the card fill its row", () => {
    const { container } = renderSection([work(1), work(2, REMOTE_COVER_URL)]);

    const images = [...container.querySelectorAll("img")];
    expect(images).toHaveLength(2);
    for (const image of images) {
      expect(image).toHaveClass("aspect-3/2", "w-full");
      expect(image.className).not.toMatch(/aspect-\S*auto/);
    }
    for (const link of screen.getAllByRole("link")) expect(link).toHaveClass("h-full");
  });

  // implements FR-1 of uniform-featured-covers
  it("fills the box from the top of the picture and stays centred sideways", () => {
    const { container } = renderSection([work(1, REMOTE_COVER_URL)]);

    const image = container.querySelector("img");
    expect(image).toHaveClass("object-cover", "object-top");
    expect(image?.className).not.toMatch(/object-(top-)?(left|right)/);
  });

  // implements FR-2 of uniform-featured-covers
  it("shows the shared picture in the same box, and no icon, for a poem without a picture", () => {
    const { container } = renderSection([work(1, REMOTE_COVER_URL), work(2, null)]);

    const [cover, placeholder] = [...container.querySelectorAll("img")];
    expect(sourceOf(placeholder)).toContain(WORK_COVER_PLACEHOLDER_PATH);
    expect(sourceOf(cover)).not.toContain(WORK_COVER_PLACEHOLDER_PATH);
    expect(placeholder.className).toBe(cover.className);
    expect(container.querySelector("a svg")).toBeNull();
  });

  // implements FR-2 of uniform-featured-covers
  it("shows one and the same picture, with nothing chosen by theme, for every poem without a picture", () => {
    const { container } = renderSection([work(1, null), work(2, null)]);

    const images = [...container.querySelectorAll("img")];
    expect(images).toHaveLength(2);
    expect(sourceOf(images[0])).toBe(sourceOf(images[1]));
    for (const image of images) expect(image.className).not.toContain("dark");
  });

  // implements NFR-1 of uniform-featured-covers
  it("keeps the shared picture decorative and the link named title and author", () => {
    const { container } = renderSection([work(1, null)]);

    expect(container.querySelector("img")).toHaveAttribute("alt", "");
    expect(screen.getByRole("link", { name: "Стихотворение 1, Автор 1" })).toBeInTheDocument();
  });
});
