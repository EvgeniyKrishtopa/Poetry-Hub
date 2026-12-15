import { render, screen } from "@testing-library/react";
import { Suspense, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { requireSession } from "@/features/auth";
import { PoemArticle, PoemPageSkeleton, type Poem } from "@/features/poems";
import { JsonLd } from "@/shared/lib/seo";

import { CreatedPoemNotice } from "../../components/CreatedPoemNotice/CreatedPoemNotice";
import { DeletePoemButton } from "../../components/DeletePoemButton/DeletePoemButton";
import { EditPoemButton } from "../../components/EditPoemButton/EditPoemButton";
import { OwnPoemContent } from "../../components/OwnPoemContent/OwnPoemContent";
import { OwnPoemPage } from "../../components/OwnPoemPage/OwnPoemPage";
import { getOwnPoem } from "../../dal/own-poem";

vi.mock("@/features/auth", () => ({ requireSession: vi.fn() }));
vi.mock("@/features/poems", () => ({ PoemArticle: vi.fn(), PoemPageSkeleton: vi.fn() }));
vi.mock("../../dal/own-poem", () => ({ getOwnPoem: vi.fn() }));
vi.mock("../../actions/delete-poem.actions", () => ({ deletePoemAction: vi.fn() }));
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

const USER_ID = "2b3c4d5e-6f70-4a1b-9c2d-3e4f5a6b7c8d";
const POEM_ID = "30000000-0000-4000-8000-000000000021";
const POEM: Poem = {
  id: POEM_ID,
  title: "Осенний сад",
  text: "строка",
  illustrationUrl: null,
  illustrationSize: null,
  publishedAt: "2026-10-01",
  modifiedAt: "2026-10-01",
  genreId: null,
  collectionId: null,
};

type ContentElement = ReactElement<{
  children: [
    ReactElement<{ poemId: string }>,
    ReactElement<{ poem: Poem }>,
    ReactElement<{ className: string; children: [ReactElement<{ poemId: string }>, ReactElement<{ poemId: string; title: string }>] }>,
  ];
}>;

async function content(): Promise<ContentElement> {
  return (await OwnPoemContent({ poemId: Promise.resolve(POEM_ID) })) as ContentElement;
}

beforeEach(() => {
  vi.mocked(requireSession).mockResolvedValue({ state: "signed-in", userId: USER_ID, aal: "aal1", amr: [] });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("OwnPoemContent", () => {
  // An async Server Component can't render in jsdom, so these check the tree it returns.
  // implements FR-7, FR-5 of add-poem-creation
  it("renders the created-poem notice for this id above the poem's shared article", async () => {
    vi.mocked(getOwnPoem).mockResolvedValue({ ok: true, poem: POEM });

    const [notice, article] = (await content()).props.children;

    expect(getOwnPoem).toHaveBeenCalledExactlyOnceWith(POEM_ID);
    expect(notice.type).toBe(CreatedPoemNotice);
    expect(notice.props.poemId).toBe(POEM_ID);
    expect(article.type).toBe(PoemArticle);
    expect(article.props.poem).toBe(POEM);
    // implements FR-4 of web-vitals-and-search-visibility: the owner's page shows no author line
    expect(Object.keys(article.props)).toEqual(["poem"]);
  });

  // implements FR-5 of web-vitals-and-search-visibility: the page is private, so it describes itself to no crawler
  it("holds no JSON-LD block among its children", async () => {
    vi.mocked(getOwnPoem).mockResolvedValue({ ok: true, poem: POEM });

    const children = (await content()).props.children;

    expect(children.map((child) => child.type)).not.toContain(JsonLd);
  });

  // implements FR-1 of delete-poem
  // implements FR-1 of edit-poem
  it("renders the edit and the delete buttons in one wrapping row below the poem, edit first", async () => {
    vi.mocked(getOwnPoem).mockResolvedValue({ ok: true, poem: POEM });

    const [, , row] = (await content()).props.children;
    const [edit, remove] = row.props.children;

    expect(row.props.className).toContain("flex-wrap");
    expect(row.props.className).toContain("gap-2");
    expect(edit.type).toBe(EditPoemButton);
    expect(edit.props).toEqual({ poemId: POEM_ID });
    expect(remove.type).toBe(DeletePoemButton);
    expect(remove.props).toEqual({ poemId: POEM_ID, title: POEM.title });
  });

  // implements FR-7 of add-poem-creation
  // implements FR-1 of delete-poem: no poem, no button
  it("renders the 404 page for a poem that isn't the author's own", async () => {
    vi.mocked(getOwnPoem).mockResolvedValue({ ok: false, reason: "not-found" });

    await expect(content()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  // implements FR-7 of add-poem-creation
  it("throws to the error screen when the poem can't be read", async () => {
    vi.mocked(getOwnPoem).mockResolvedValue({ ok: false, reason: "unavailable" });

    await expect(content()).rejects.toThrow("Own poem page unavailable");
  });

  // implements FR-7 of add-poem-creation
  it("reads nothing when the session gate redirects", async () => {
    const redirect = new Error("NEXT_REDIRECT");
    vi.mocked(requireSession).mockRejectedValue(redirect);

    await expect(content()).rejects.toBe(redirect);
    expect(getOwnPoem).not.toHaveBeenCalled();
  });
});

describe("EditPoemButton", () => {
  // implements FR-1 of edit-poem
  it("is a link «Редактировать произведение» to the poem's edit page", () => {
    render(<EditPoemButton poemId={POEM_ID} />);

    expect(screen.getByRole("link", { name: "Редактировать произведение" })).toHaveAttribute(
      "href",
      `/account/poems/${POEM_ID}/edit`,
    );
  });
});

describe("OwnPoemPage", () => {
  // implements FR-7, FR-13 of add-poem-creation
  it("streams the poem behind the public poem page's skeleton, on a lang=ru root", () => {
    const poemId = Promise.resolve(POEM_ID);
    const element = OwnPoemPage({ poemId }) as ReactElement<{
      lang: string;
      children: ReactElement<{ fallback: ReactElement; children: ReactElement<{ poemId: Promise<string> }> }>;
    }>;

    expect(element.props.lang).toBe("ru");
    const boundary = element.props.children;
    expect(boundary.type).toBe(Suspense);
    expect(boundary.props.fallback.type).toBe(PoemPageSkeleton);
    expect(boundary.props.children.type).toBe(OwnPoemContent);
    expect(boundary.props.children.props.poemId).toBe(poemId);
  });
});
