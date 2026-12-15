import { render, screen } from "@testing-library/react";
import { notFound } from "next/navigation";
import { Suspense, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getPublicAuthorName } from "@/features/authors";
import { JsonLd, type JsonLdNode } from "@/shared/lib/seo";

import { PoemArticle } from "../../components/PoemArticle/PoemArticle";
import type { PoemArticleProps } from "../../components/PoemArticle/PoemArticle.types";
import { PoemPage } from "../../components/PoemPage/PoemPage";
import { PoemPageContent } from "../../components/PoemPageContent/PoemPageContent";
import { PoemPageSkeleton } from "../../components/PoemPageSkeleton/PoemPageSkeleton";
import { PoemView } from "../../components/PoemView/PoemView";
import { getAuthorPoem } from "../../dal/author-poems";
import { getPoemGenreName } from "../../dal/poem-genres";
import { buildPoemJsonLd } from "../../model/poem-json-ld";
import { AUTUMN_GARDEN, FIXTURE_AUTHOR_ID } from "../poem-fixtures";

vi.mock("@/features/authors", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/authors")>()),
  getPublicAuthorName: vi.fn(),
}));
vi.mock("../../dal/author-poems", () => ({ getAuthorPoem: vi.fn() }));
vi.mock("../../dal/poem-genres", () => ({ getPoemGenreName: vi.fn() }));
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
}));

const AUTHOR_ID = FIXTURE_AUTHOR_ID;
const POEM_ID = AUTUMN_GARDEN.id;

function renderContent(poemId = POEM_ID) {
  return PoemPageContent({ authorId: Promise.resolve(AUTHOR_ID), poemId: Promise.resolve(poemId) });
}

/** The article inside the content's fragment, after the JSON-LD block; with no moderation function nothing follows it. */
function articleOf(content: unknown): ReactElement<PoemArticleProps> {
  const { children } = (content as ReactElement<{ children: [unknown, ReactElement<PoemArticleProps>, unknown] }>).props;
  expect(children[2]).toBeNull();
  return children[1];
}

beforeEach(() => {
  vi.mocked(getPoemGenreName).mockResolvedValue({ kind: "none" });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("PoemPageContent", () => {
  // implements FR-5 of web-vitals-and-search-visibility
  it("opens with the poem's CreativeWork block: author, both dates and the genre read from the current list", async () => {
    vi.mocked(getPublicAuthorName).mockResolvedValue({ ok: true, name: "Anna Akhmatova" });
    vi.mocked(getAuthorPoem).mockResolvedValue({ ok: true, poem: AUTUMN_GARDEN });
    vi.mocked(getPoemGenreName).mockResolvedValue({ kind: "named", name: "Лирика" });

    const content = (await renderContent()) as ReactElement<{ children: [ReactElement<{ data: JsonLdNode }>] }>;
    const jsonLd = content.props.children[0];

    expect(getPoemGenreName).toHaveBeenCalledWith(AUTUMN_GARDEN.genreId);
    expect(jsonLd.type).toBe(JsonLd);
    expect(jsonLd.props.data).toEqual(
      buildPoemJsonLd({
        poem: AUTUMN_GARDEN,
        authorId: AUTHOR_ID,
        authorName: "Anna Akhmatova",
        genre: { kind: "named", name: "Лирика" },
      }),
    );
    expect(jsonLd.props.data["@type"]).toBe("CreativeWork");
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("builds no JSON-LD for a poem that isn't there or can't be read", async () => {
    vi.mocked(getPublicAuthorName).mockResolvedValue({ ok: true, name: "Anna Akhmatova" });
    vi.mocked(getAuthorPoem).mockResolvedValueOnce({ ok: false, reason: "not-found" });
    await expect(renderContent()).rejects.toThrow("404");

    vi.mocked(getAuthorPoem).mockResolvedValueOnce({ ok: false, reason: "unavailable" });
    await expect(renderContent()).rejects.toThrow("Poem page unavailable");

    expect(getPoemGenreName).not.toHaveBeenCalled();
  });

  // implements FR-4, FR-5 of add-author-poems
  it("renders a found author's poem as the shared poem article", async () => {
    vi.mocked(getPublicAuthorName).mockResolvedValue({ ok: true, name: "Anna Akhmatova" });
    vi.mocked(getAuthorPoem).mockResolvedValue({ ok: true, poem: AUTUMN_GARDEN });

    const element = articleOf(await renderContent());

    expect(getAuthorPoem).toHaveBeenCalledWith(AUTHOR_ID, POEM_ID);
    expect(element.type).toBe(PoemArticle);
    expect(element.props.poem).toBe(AUTUMN_GARDEN);
  });

  // implements FR-4 of web-vitals-and-search-visibility
  it("passes the author's name and page path on, so the article shows the author line", async () => {
    vi.mocked(getPublicAuthorName).mockResolvedValue({ ok: true, name: "Anna Akhmatova" });
    vi.mocked(getAuthorPoem).mockResolvedValue({ ok: true, poem: AUTUMN_GARDEN });

    const element = articleOf(await renderContent());

    expect(element.props.author).toEqual({ name: "Anna Akhmatova", href: `/authors/${AUTHOR_ID}` });
  });

  // implements FR-1 of edit-poem: the public poem page offers no editing, even to its author
  it("shows no «Редактировать произведение» link", async () => {
    vi.mocked(getPublicAuthorName).mockResolvedValue({ ok: true, name: "Anna Akhmatova" });
    vi.mocked(getAuthorPoem).mockResolvedValue({ ok: true, poem: AUTUMN_GARDEN });

    // The async article can't render in jsdom: the page is the article alone, and the view it renders has no link.
    const element = articleOf(await renderContent());
    expect(element.type).toBe(PoemArticle);
    expect(Object.keys(element.props)).toEqual(["poem", "author"]);

    render(<PoemView poem={AUTUMN_GARDEN} genre={{ kind: "none" }} />);
    expect(screen.getByText(AUTUMN_GARDEN.title)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Редактировать произведение" })).toBeNull();
  });

  // implements FR-10 of admin-moderation
  it("puts what the moderation function returns after the article, called with the poem's id, title and author", async () => {
    vi.mocked(getPublicAuthorName).mockResolvedValue({ ok: true, name: "Anna Akhmatova" });
    vi.mocked(getAuthorPoem).mockResolvedValue({ ok: true, poem: AUTUMN_GARDEN });
    const renderModeration = vi.fn(() => <p>control</p>);

    // The async article can't render in jsdom, so the fragment's children are checked instead.
    const element = (await PoemPageContent({
      authorId: Promise.resolve(AUTHOR_ID),
      poemId: Promise.resolve(POEM_ID),
      renderModeration,
    })) as ReactElement<{ children: [ReactElement, ReactElement, ReactElement] }>;
    const [, article, control] = element.props.children;

    expect(renderModeration).toHaveBeenCalledWith({
      id: AUTUMN_GARDEN.id,
      title: AUTUMN_GARDEN.title,
      authorId: AUTHOR_ID,
      authorName: "Anna Akhmatova",
    });
    expect(article.type).toBe(PoemArticle);
    expect(control.type).toBe("p");
  });

  // implements FR-10 of admin-moderation: no control on a soft 404
  it("never calls the moderation function for a poem that isn't there", async () => {
    vi.mocked(getPublicAuthorName).mockResolvedValue({ ok: true, name: "Anna Akhmatova" });
    vi.mocked(getAuthorPoem).mockResolvedValue({ ok: false, reason: "not-found" });
    const renderModeration = vi.fn();

    await expect(
      PoemPageContent({ authorId: Promise.resolve(AUTHOR_ID), poemId: Promise.resolve(POEM_ID), renderModeration }),
    ).rejects.toThrow("404");
    expect(renderModeration).not.toHaveBeenCalled();
  });

  // implements FR-5 of add-author-poems
  it("calls notFound() for an unknown or malformed author, without reading the poem", async () => {
    vi.mocked(getPublicAuthorName).mockResolvedValue({ ok: false, reason: "not-found" });

    await expect(renderContent()).rejects.toThrow("404");
    expect(notFound).toHaveBeenCalledOnce();
    expect(getAuthorPoem).not.toHaveBeenCalled();
  });

  // implements FR-5 of add-author-poems
  it("calls notFound() for a poem that isn't the author's", async () => {
    vi.mocked(getPublicAuthorName).mockResolvedValue({ ok: true, name: "Anna Akhmatova" });
    vi.mocked(getAuthorPoem).mockResolvedValue({ ok: false, reason: "not-found" });

    await expect(renderContent("no-such-poem")).rejects.toThrow("404");
    expect(notFound).toHaveBeenCalledOnce();
  });

  // implements FR-5 of add-author-poems
  it("throws to the route's error screen when the author is unavailable", async () => {
    vi.mocked(getPublicAuthorName).mockResolvedValue({ ok: false, reason: "unavailable" });

    await expect(renderContent()).rejects.toThrow("Poem page unavailable");
    expect(notFound).not.toHaveBeenCalled();
  });

  // implements FR-9 of add-poem-creation
  it("throws to the route's error screen when the poems are unavailable", async () => {
    vi.mocked(getPublicAuthorName).mockResolvedValue({ ok: true, name: "Anna Akhmatova" });
    vi.mocked(getAuthorPoem).mockResolvedValue({ ok: false, reason: "unavailable" });

    await expect(renderContent()).rejects.toThrow("Poem page unavailable");
    expect(notFound).not.toHaveBeenCalled();
  });
});

describe("PoemPage", () => {
  // An async Server Component can't render in jsdom, so this checks the tree the wrapper returns.
  it("streams the content inside Suspense, with the shared poem page skeleton as its fallback", () => {
    const authorId = Promise.resolve(AUTHOR_ID);
    const poemId = Promise.resolve(POEM_ID);
    const element = PoemPage({ authorId, poemId });
    expect(element.type).toBe(Suspense);
    const { fallback, children } = element.props as {
      fallback: ReactElement;
      children: ReactElement<{ authorId: unknown; poemId: unknown }>;
    };

    expect(children.type).toBe(PoemPageContent);
    expect(children.props).toEqual({ authorId, poemId });
    expect(fallback.type).toBe(PoemPageSkeleton);
  });
});
