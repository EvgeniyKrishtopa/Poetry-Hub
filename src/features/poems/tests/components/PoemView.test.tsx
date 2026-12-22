import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { INDENT_STEP } from "@/shared/lib/markdown/markdown.constants";

import { PoemView } from "../../components/PoemView/PoemView";
import type { Poem, PoemGenreName } from "../../model/poem.types";
import { AUTUMN_GARDEN } from "../poem-fixtures";

const LYRIC: PoemGenreName = { kind: "named", name: "Лирика" };
const NO_GENRE: PoemGenreName = { kind: "none" };

const [STANZA_ONE, STANZA_TWO] = AUTUMN_GARDEN.text.split("\n\n");

function follows(earlier: Node, later: Node): boolean {
  return Boolean(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING);
}

function renderText(text: string) {
  return render(<PoemView poem={{ ...AUTUMN_GARDEN, text }} genre={LYRIC} />);
}

describe("PoemView", () => {
  // implements FR-7 of long-title-overflow
  it("balances the lines of the heading and keeps the whole title", () => {
    const longTitle = "Очень длинное название стихотворения ".repeat(3).trim();
    render(<PoemView poem={{ ...AUTUMN_GARDEN, title: longTitle }} genre={LYRIC} />);

    const heading = screen.getByRole("heading", { level: 1, name: longTitle });
    expect(heading).toHaveClass("text-balance");
    expect(heading).not.toHaveClass("line-clamp-2");
  });

  // implements FR-4, NFR-6 of add-author-poems
  it("shows the illustration first, then the h1, the stanzas, and the footer, on a lang=ru root", () => {
    const { container } = render(<PoemView poem={AUTUMN_GARDEN} genre={LYRIC} />);

    const image = screen.getByRole("img", { name: "Иллюстрация: Осенний сад" });
    const heading = screen.getByRole("heading", { level: 1, name: "Осенний сад" });
    // A footer inside an article is not a contentinfo landmark, so it's found by tag.
    const footer = container.querySelector("article > footer");
    const paragraphs = container.querySelectorAll("p");

    expect(footer).not.toBeNull();
    expect(paragraphs).toHaveLength(2);
    expect(follows(image, heading)).toBe(true);
    expect(follows(heading, paragraphs[0])).toBe(true);
    expect(follows(paragraphs[1], footer as Node)).toBe(true);
    expect(container.firstElementChild).toHaveAttribute("lang", "ru");
  });

  // implements FR-4 of web-vitals-and-search-visibility
  it("shows the author line between the title and the text, linking to the author's page", () => {
    const author = { name: "Anna Akhmatova", href: "/authors/8f14e45f" };
    const { container } = render(<PoemView poem={AUTUMN_GARDEN} genre={LYRIC} author={author} />);

    const image = screen.getByRole("img", { name: "Иллюстрация: Осенний сад" });
    const heading = screen.getByRole("heading", { level: 1, name: "Осенний сад" });
    const link = screen.getByRole("link", { name: "Anna Akhmatova" });
    const footer = container.querySelector("article > footer");
    const [firstStanza] = container.querySelectorAll("p");

    expect(link).toHaveAttribute("href", "/authors/8f14e45f");
    expect(follows(image, heading)).toBe(true);
    expect(follows(heading, link)).toBe(true);
    expect(follows(link, firstStanza)).toBe(true);
    expect(follows(firstStanza, footer as Node)).toBe(true);
  });

  // implements FR-4 of web-vitals-and-search-visibility
  it("keeps the title and the author line together, closer than the article's block gap", () => {
    render(<PoemView poem={AUTUMN_GARDEN} genre={LYRIC} author={{ name: "Anna", href: "/authors/a" }} />);

    const group = screen.getByRole("heading", { level: 1 }).parentElement;
    expect(group).toHaveClass("gap-2");
    expect(group).toContainElement(screen.getByRole("link", { name: "Anna" }));
  });

  // implements FR-4 of web-vitals-and-search-visibility
  it("shows no author line when none is passed, so the poem's only link target stays absent", () => {
    render(<PoemView poem={AUTUMN_GARDEN} genre={LYRIC} />);

    expect(screen.queryByRole("link")).toBeNull();
  });

  // implements FR-4 of web-vitals-and-search-visibility
  it("starts with the heading group when the poem has no illustration but an author line", () => {
    const poem: Poem = { ...AUTUMN_GARDEN, illustrationUrl: null };
    const { container } = render(<PoemView poem={poem} genre={LYRIC} author={{ name: "Anna", href: "/authors/a" }} />);

    const first = container.querySelector("article")?.firstElementChild;
    expect(first).toContainElement(screen.getByRole("heading", { level: 1 }));
  });

  // implements FR-7 of ui-polish-and-theme-switcher
  it("shows the illustration whole: column-wide, at most 80% of the viewport high, never cropped", () => {
    render(<PoemView poem={AUTUMN_GARDEN} genre={LYRIC} />);

    const image = screen.getByRole("img");
    expect(image).toHaveClass("w-auto", "max-w-full", "h-auto", "max-h-[80vh]", "object-contain", "rounded-2xl");
    expect(image).toHaveClass("aspect-[auto_16/9]");
    // The frame hugs the picture and starts at the text's left edge: no empty band beside it.
    expect(image).toHaveClass("self-start");
    expect(image).not.toHaveClass("mx-auto");
    expect(image).not.toHaveClass("w-full", "bg-surface");
    expect(image).not.toHaveClass("object-cover");
  });

  // implements FR-3 of web-vitals-and-search-visibility
  it("holds the box of a stored size: its ratio and a width capped by the viewport share, no 16:9 classes", () => {
    const poem = { ...AUTUMN_GARDEN, illustrationSize: { width: 1024, height: 1536 } };
    render(<PoemView poem={poem} genre={LYRIC} />);

    const image = screen.getByRole("img");
    expect(image).toHaveAttribute("width", "1024");
    expect(image).toHaveAttribute("height", "1536");
    expect(image.style.aspectRatio).toBe("1024 / 1536");
    // jsdom folds the calc into a number; the exact string is covered by the illustration-box test.
    expect(image.style.width).toMatch(/^min\(100%, .*vh\)$/);
    expect(image).not.toHaveClass("aspect-[auto_16/9]", "max-h-[80vh]", "w-auto");
    expect(image).toHaveClass("self-start", "max-w-full", "object-contain");
  });

  // implements FR-3 of web-vitals-and-search-visibility
  it("keeps the 16:9 classes and sets no inline box for an illustration without a stored size", () => {
    render(<PoemView poem={AUTUMN_GARDEN} genre={LYRIC} />);

    const image = screen.getByRole("img");
    expect(image).toHaveClass("aspect-[auto_16/9]", "max-h-[80vh]", "w-auto");
    expect(image.style.aspectRatio).toBe("");
    expect(image.style.width).toBe("");
  });

  // implements NFR-1 of web-vitals-and-search-visibility
  it("asks for the illustration with high fetch priority", () => {
    render(<PoemView poem={AUTUMN_GARDEN} genre={LYRIC} />);

    expect(screen.getByRole("img")).toHaveAttribute("fetchpriority", "high");
  });

  // implements FR-9 of add-poem-creation
  it("serves a hosted illustration through the image optimizer", () => {
    const hostedUrl = "https://abc.supabase.co/storage/v1/object/public/poem-illustrations/a/b.png";
    render(<PoemView poem={{ ...AUTUMN_GARDEN, illustrationUrl: hostedUrl }} genre={LYRIC} />);

    const src = screen.getByRole("img").getAttribute("src") ?? "";
    expect(src).toContain("/_next/image");
    expect(decodeURIComponent(src)).toContain(hostedUrl);
  });

  // implements FR-9 of add-poem-creation: Next refuses to optimize a local-stack host, so it's served as is
  it("serves a local-stack illustration straight from Storage, not through the optimizer", () => {
    const localUrl = "http://127.0.0.1:54321/storage/v1/object/public/poem-illustrations/a/b.png";
    render(<PoemView poem={{ ...AUTUMN_GARDEN, illustrationUrl: localUrl }} genre={LYRIC} />);

    expect(screen.getByRole("img")).toHaveAttribute("src", localUrl);
  });

  // implements FR-9 of add-poem-creation
  it("starts with the heading and holds no image when the poem has no illustration", () => {
    const poem: Poem = { ...AUTUMN_GARDEN, illustrationUrl: null };
    const { container } = render(<PoemView poem={poem} genre={LYRIC} />);

    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector("article")?.firstElementChild?.tagName).toBe("H1");
  });

  // implements FR-4 of add-author-poems
  // implements FR-10 of add-poem-creation
  it("keeps every line break inside a stanza, in the poem Markdown styles", () => {
    const { container } = render(<PoemView poem={AUTUMN_GARDEN} genre={LYRIC} />);

    const [first, second] = container.querySelectorAll("p");
    expect(first.textContent).toBe(STANZA_ONE);
    expect(second.textContent).toBe(STANZA_TWO);
    expect(first.parentElement).toHaveClass("poem");
  });

  // implements FR-4, NFR-6 of add-author-poems
  // implements FR-9 of add-poem-creation
  it("shows the date in a <time datetime> element and the named genre line in the footer", () => {
    const { container } = render(<PoemView poem={AUTUMN_GARDEN} genre={LYRIC} />);

    const footer = container.querySelector("article > footer");
    const time = footer?.querySelector("time");
    expect(time).toHaveAttribute("datetime", "2026-03-12");
    expect(time).toHaveTextContent("12 марта 2026 г.");
    expect(footer).toHaveTextContent("Жанр: Лирика");
  });

  // implements FR-10 of add-poem-creation
  it("leaves the genre line out when there is no genre name", () => {
    const { container } = render(<PoemView poem={AUTUMN_GARDEN} genre={NO_GENRE} />);

    const footer = container.querySelector("article > footer");
    expect(footer).not.toHaveTextContent("Жанр");
    expect(footer?.querySelector("time")).not.toBeNull();
  });

  // implements FR-10 of add-poem-creation
  it("renders Markdown bold and keeps a single line break visible", () => {
    const { container } = renderText("**Тёмный** сад\nи тишина");

    expect(container.querySelector("strong")).toHaveTextContent("Тёмный");
    expect(container.querySelector("p")?.textContent).toBe("Тёмный сад\nи тишина");
  });

  // implements FR-10 of add-poem-creation
  it("shows the epigraph, the part separator between stanzas, and an indented line's em spaces", () => {
    const { container } = renderText(`> Эпиграф\n\nпервая\n\n* * *\n\nвторая\n${INDENT_STEP}сдвинутая`);

    expect(container.querySelector("blockquote")).toHaveClass("epigraph");
    const separator = screen.getByRole("separator");
    const [, first, second] = container.querySelectorAll("p");
    expect(follows(first, separator)).toBe(true);
    expect(follows(separator, second)).toBe(true);
    expect(second.textContent).toBe(`вторая\n${INDENT_STEP}сдвинутая`);
  });

  // implements NFR-5 of add-poem-creation
  it("renders no script or raw tag, and a link as its text", () => {
    const { container } = renderText("<b>plain</b> [сайт](https://evil.example)\n\n<script>alert(1)</script>");

    expect(container.querySelector("script, b, a")).toBeNull();
    expect(container).toHaveTextContent("plain сайт");
    expect(container).not.toHaveTextContent("alert(1)");
  });
});
