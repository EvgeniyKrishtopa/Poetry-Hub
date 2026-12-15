import { describe, expect, it } from "vitest";

import { AUTHORS_PATH, type PublicAuthorNameResult } from "@/features/authors";
import type { PublicCollectionResult } from "@/features/collections";
import type { AuthorPoemResult } from "@/features/poems";
import { ACCOUNT_PATH, POEM_MANAGEMENT_PATH } from "@/shared/config/account-paths";
import { HOME_PATH } from "@/shared/config/constants";

import { buildTrail } from "../../model/build-trail";
import { matchRoute } from "../../model/match-route";

const ANNA_ID = "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b";
const AUTHOR_MATCH = { kind: "author", id: ANNA_ID } as const;

const HOME = { kind: "link", label: "Главная", href: HOME_PATH } as const;
const AUTHORS = { kind: "link", label: "Наши авторы", href: AUTHORS_PATH } as const;

describe("buildTrail", () => {
  // implements FR-1, FR-6 of add-breadcrumbs
  it("shows no trail for a route with no match", () => {
    expect(buildTrail({ kind: "none" })).toEqual({ kind: "none" });
  });

  // implements FR-2, FR-3 of add-breadcrumbs
  it("prepends «Главная» as a link home to a static match, keeping the last item current", () => {
    const match = {
      kind: "static",
      items: [
        { kind: "link", label: "Мастерская поэта", href: ACCOUNT_PATH },
        { kind: "current", label: "Профиль автора" },
      ],
    } as const;

    expect(buildTrail(match)).toEqual({ kind: "shown", items: [HOME, ...match.items] });
  });

  // implements FR-3, FR-4 of add-breadcrumbs
  it("ends an author trail with the author's name, after «Наши авторы» linking to the directory", () => {
    expect(buildTrail(AUTHOR_MATCH, { ok: true, name: "Анна Ахматова" })).toEqual({
      kind: "shown",
      items: [HOME, AUTHORS, { kind: "current", label: "Анна Ахматова" }],
    });
  });

  // implements FR-4 of add-breadcrumbs
  it("ends an author trail with «Автор» when the author read is unavailable", () => {
    expect(buildTrail(AUTHOR_MATCH, { ok: false, reason: "unavailable" })).toEqual({
      kind: "shown",
      items: [HOME, AUTHORS, { kind: "current", label: "Автор" }],
    });
  });

  // implements FR-4 of add-breadcrumbs
  it("falls back to «Автор» when an author match comes with no name result", () => {
    expect(buildTrail(AUTHOR_MATCH)).toEqual({
      kind: "shown",
      items: [HOME, AUTHORS, { kind: "current", label: "Автор" }],
    });
  });

  // implements FR-4 of add-about-page
  it("builds «Главная» › «О проекте» for the about page", () => {
    expect(buildTrail(matchRoute(["about"]))).toEqual({
      kind: "shown",
      items: [HOME, { kind: "current", label: "О проекте" }],
    });
  });

  // implements FR-4 of add-privacy-policy-page
  it("builds «Главная» › «Политика конфиденциальности» for the privacy page", () => {
    expect(buildTrail(matchRoute(["privacy"]))).toEqual({
      kind: "shown",
      items: [HOME, { kind: "current", label: "Политика конфиденциальности" }],
    });
  });

  // implements FR-21 of admin-moderation
  it("builds «Главная» › «Админка» for the admin page, the last item current and not a link", () => {
    expect(buildTrail(matchRoute(["admin"]))).toEqual({
      kind: "shown",
      items: [HOME, { kind: "current", label: "Админка" }],
    });
  });

  // implements FR-4 of admin-violations-feedback
  it("builds «Главная» › «Админка» › «Список нарушителей» for the review list, only the middle one a link", () => {
    expect(buildTrail(matchRoute(["admin", "violations"]))).toEqual({
      kind: "shown",
      items: [HOME, { kind: "link", label: "Админка", href: "/admin" }, { kind: "current", label: "Список нарушителей" }],
    });
  });

  // implements FR-9 of home-page-sections
  it("builds «Главная» › «Админка» › «Главная страница» for the home choice, only the middle one a link", () => {
    expect(buildTrail(matchRoute(["admin", "home"]))).toEqual({
      kind: "shown",
      items: [HOME, { kind: "link", label: "Админка", href: "/admin" }, { kind: "current", label: "Главная страница" }],
    });
  });

  // implements FR-4 of add-breadcrumbs
  it("shows no trail for an author that doesn't exist", () => {
    expect(buildTrail(AUTHOR_MATCH, { ok: false, reason: "not-found" })).toEqual({ kind: "none" });
  });
});

describe("buildTrail on the poem routes", () => {
  const POEM_ID = "30000000-0000-4000-8000-000000000021";
  const POEM_MATCH = { kind: "author-poem", authorId: ANNA_ID, poemId: POEM_ID } as const;

  const ANNA = { ok: true, name: "Анна Ахматова" } as const;
  const AUTHOR_UNAVAILABLE = { ok: false, reason: "unavailable" } as const;
  const AUTHOR_NOT_FOUND = { ok: false, reason: "not-found" } as const;
  const POEM_FOUND: AuthorPoemResult = {
    ok: true,
    poem: {
      id: POEM_ID,
      title: "Осенний сад",
      text: "Строка",
      illustrationUrl: null,
      illustrationSize: null,
      publishedAt: "2026-03-12",
      modifiedAt: "2026-03-12",
      genreId: null,
      collectionId: null,
    },
  };
  const POEM_NOT_FOUND: AuthorPoemResult = { ok: false, reason: "not-found" };
  const POEM_UNAVAILABLE: AuthorPoemResult = { ok: false, reason: "unavailable" };

  const AUTHOR_HREF = `/authors/${ANNA_ID}`;

  // implements FR-7 of refine-author-page-and-contact
  it("ends the poem trail on the poem's title, right after the author's name linking to the author page", () => {
    expect(buildTrail(POEM_MATCH, ANNA, POEM_FOUND)).toEqual({
      kind: "shown",
      items: [
        HOME,
        AUTHORS,
        { kind: "link", label: "Анна Ахматова", href: AUTHOR_HREF },
        { kind: "current", label: "Осенний сад" },
      ],
    });
  });

  // implements FR-7 of refine-author-page-and-contact
  it("keeps «Автор» as a link to the author page when the author read is unavailable", () => {
    expect(buildTrail(POEM_MATCH, AUTHOR_UNAVAILABLE, POEM_FOUND)).toEqual({
      kind: "shown",
      items: [
        HOME,
        AUTHORS,
        { kind: "link", label: "Автор", href: AUTHOR_HREF },
        { kind: "current", label: "Осенний сад" },
      ],
    });
  });

  // implements FR-8 of add-author-poems
  it("shows no trail for an author that doesn't exist", () => {
    expect(buildTrail(POEM_MATCH, AUTHOR_NOT_FOUND, POEM_FOUND)).toEqual({ kind: "none" });
    expect(buildTrail(POEM_MATCH, AUTHOR_NOT_FOUND, POEM_NOT_FOUND)).toEqual({ kind: "none" });
  });

  // implements FR-8 of add-author-poems
  it("shows no trail for a poem that isn't the author's", () => {
    expect(buildTrail(POEM_MATCH, ANNA, POEM_NOT_FOUND)).toEqual({ kind: "none" });
  });

  // implements FR-8, FR-12 of add-author-poems
  it("ends on «Автор» as the current item when the author is unavailable and the poem isn't found", () => {
    expect(buildTrail(POEM_MATCH, AUTHOR_UNAVAILABLE, POEM_NOT_FOUND)).toEqual({
      kind: "shown",
      items: [HOME, AUTHORS, { kind: "current", label: "Автор" }],
    });
  });

  // breadcrumbs FR-4 (add-poem-creation): the poem page shows the error screen, so the trail ends at the author.
  it("ends on the author's name as the current item when the poem read is unavailable", () => {
    expect(buildTrail(POEM_MATCH, ANNA, POEM_UNAVAILABLE)).toEqual({
      kind: "shown",
      items: [HOME, AUTHORS, { kind: "current", label: "Анна Ахматова" }],
    });
  });

  it("ends on «Автор» as the current item when both the author and the poem reads are unavailable", () => {
    expect(buildTrail(POEM_MATCH, AUTHOR_UNAVAILABLE, POEM_UNAVAILABLE)).toEqual({
      kind: "shown",
      items: [HOME, AUTHORS, { kind: "current", label: "Автор" }],
    });
  });

  it("shows no trail for an unknown author even when the poem read is unavailable", () => {
    expect(buildTrail(POEM_MATCH, AUTHOR_NOT_FOUND, POEM_UNAVAILABLE)).toEqual({ kind: "none" });
  });

  // implements FR-8 of add-author-poems
  it("shows no trail for a poem match that comes with no poem result", () => {
    expect(buildTrail(POEM_MATCH, ANNA)).toEqual({ kind: "none" });
  });
});

describe("buildTrail on the poem management routes", () => {
  const POEM_ID = "30000000-0000-4000-8000-000000000021";
  const OWN_POEM_MATCH = { kind: "own-poem", poemId: POEM_ID } as const;
  const OWN_POEM_EDIT_MATCH = { kind: "own-poem-edit", poemId: POEM_ID } as const;
  const COLLECTION_ID = "40000000-0000-4000-8000-000000000041";

  const ACCOUNT_LINK = { kind: "link", label: "Мастерская поэта", href: ACCOUNT_PATH } as const;
  const MANAGEMENT_LINK = { kind: "link", label: "Управление произведениями", href: POEM_MANAGEMENT_PATH } as const;

  // implements FR-8 of add-poem-creation
  it("builds the list and add form trails from their static matches", () => {
    expect(buildTrail(matchRoute(["account", "poems"]))).toEqual({
      kind: "shown",
      items: [HOME, ACCOUNT_LINK, { kind: "current", label: "Управление произведениями" }],
    });
    expect(buildTrail(matchRoute(["account", "poems", "new"]))).toEqual({
      kind: "shown",
      items: [HOME, ACCOUNT_LINK, MANAGEMENT_LINK, { kind: "current", label: "Добавление нового произведения" }],
    });
  });

  // implements FR-17 of add-poem-collections
  it("builds the collection create page's trail, «Управление произведениями» a link", () => {
    expect(buildTrail(matchRoute(["account", "poems", "collections", "new"]))).toEqual({
      kind: "shown",
      items: [HOME, ACCOUNT_LINK, MANAGEMENT_LINK, { kind: "current", label: "Создание сборника" }],
    });
  });

  // implements FR-8 of add-poem-creation
  it("ends the owner's poem trail on the poem's title, after the management item linking to the list", () => {
    expect(buildTrail(OWN_POEM_MATCH, undefined, undefined, { ok: true, title: "Первый снег" })).toEqual({
      kind: "shown",
      items: [HOME, ACCOUNT_LINK, MANAGEMENT_LINK, { kind: "current", label: "Первый снег" }],
    });
  });

  // implements FR-8 of add-poem-creation
  it("shows no trail for a poem that isn't the owner's", () => {
    expect(buildTrail(OWN_POEM_MATCH, undefined, undefined, { ok: false, reason: "not-found" })).toEqual({
      kind: "none",
    });
  });

  // implements FR-8 of add-poem-creation
  it("ends on «Управление произведениями» as the current item when the poem read is unavailable", () => {
    expect(buildTrail(OWN_POEM_MATCH, undefined, undefined, { ok: false, reason: "unavailable" })).toEqual({
      kind: "shown",
      items: [HOME, ACCOUNT_LINK, { kind: "current", label: "Управление произведениями" }],
    });
  });

  it("shows no trail for an owner's poem match that comes with no title result", () => {
    expect(buildTrail(OWN_POEM_MATCH)).toEqual({ kind: "none" });
  });

  // implements FR-15 of edit-poem
  it("ends the edit page's trail on «Редактирование», after the title linking to the owner's poem page", () => {
    expect(buildTrail(OWN_POEM_EDIT_MATCH, undefined, undefined, { ok: true, title: "Первый снег" })).toEqual({
      kind: "shown",
      items: [
        HOME,
        ACCOUNT_LINK,
        MANAGEMENT_LINK,
        { kind: "link", label: "Первый снег", href: `/account/poems/${POEM_ID}` },
        { kind: "current", label: "Редактирование" },
      ],
    });
  });

  // implements FR-17 of add-poem-collections
  it("ends the collection trail on its title, after the management item linking to the list", () => {
    const match = { kind: "own-collection", collectionId: COLLECTION_ID } as const;

    expect(buildTrail(match, undefined, undefined, undefined, { ok: true, title: "Осенний цикл" })).toEqual({
      kind: "shown",
      items: [HOME, ACCOUNT_LINK, MANAGEMENT_LINK, { kind: "current", label: "Осенний цикл" }],
    });
  });

  // implements FR-17 of add-poem-collections
  it("ends the collection edit trail on «Редактирование», after the title linking to the collection page", () => {
    const match = { kind: "own-collection-edit", collectionId: COLLECTION_ID } as const;

    expect(buildTrail(match, undefined, undefined, undefined, { ok: true, title: "Осенний цикл" })).toEqual({
      kind: "shown",
      items: [
        HOME,
        ACCOUNT_LINK,
        MANAGEMENT_LINK,
        { kind: "link", label: "Осенний цикл", href: `/account/poems/collections/${COLLECTION_ID}` },
        { kind: "current", label: "Редактирование" },
      ],
    });
  });

  // implements FR-14 of add-poems-to-collections
  it("ends the collection poems trail on «Произведения сборника», after the title linking to the collection page", () => {
    const match = { kind: "own-collection-poems", collectionId: COLLECTION_ID } as const;

    expect(buildTrail(match, undefined, undefined, undefined, { ok: true, title: "Осенний цикл" })).toEqual({
      kind: "shown",
      items: [
        HOME,
        ACCOUNT_LINK,
        MANAGEMENT_LINK,
        { kind: "link", label: "Осенний цикл", href: `/account/poems/collections/${COLLECTION_ID}` },
        { kind: "current", label: "Произведения сборника" },
      ],
    });
  });

  // implements FR-14 of add-poems-to-collections
  it.each([
    [{ ok: false, reason: "not-found" }],
    [{ ok: false, reason: "unavailable" }],
    [undefined],
  ] as const)("shows no collection poems trail when the title result is %j", (title) => {
    const match = { kind: "own-collection-poems", collectionId: COLLECTION_ID } as const;

    expect(buildTrail(match, undefined, undefined, undefined, title)).toEqual({ kind: "none" });
  });

  // implements FR-17 of add-poem-collections
  it.each([
    ["own-collection", { ok: false, reason: "not-found" }],
    ["own-collection", { ok: false, reason: "unavailable" }],
    ["own-collection-edit", { ok: false, reason: "not-found" }],
    ["own-collection-edit", { ok: false, reason: "unavailable" }],
    ["own-collection", undefined],
  ] as const)("shows no %s trail when the title result is %j", (kind, title) => {
    expect(buildTrail({ kind, collectionId: COLLECTION_ID }, undefined, undefined, undefined, title)).toEqual({
      kind: "none",
    });
  });

  // implements FR-15 of edit-poem
  it("shows no edit trail for a poem that isn't the owner's, and ends on the management item when unreadable", () => {
    expect(buildTrail(OWN_POEM_EDIT_MATCH, undefined, undefined, { ok: false, reason: "not-found" })).toEqual({
      kind: "none",
    });
    expect(buildTrail(OWN_POEM_EDIT_MATCH, undefined, undefined, { ok: false, reason: "unavailable" })).toEqual({
      kind: "shown",
      items: [HOME, ACCOUNT_LINK, { kind: "current", label: "Управление произведениями" }],
    });
  });
});

describe("buildTrail on the public collection route", () => {
  const COLLECTION_ID = "5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a";
  const COLLECTION_MATCH = { kind: "author-collection", authorId: ANNA_ID, collectionId: COLLECTION_ID } as const;

  const ANNA = { ok: true, name: "Анна Ахматова" } as const;
  const AUTHOR_UNAVAILABLE = { ok: false, reason: "unavailable" } as const;
  const AUTHOR_NOT_FOUND = { ok: false, reason: "not-found" } as const;
  const COLLECTION_FOUND: PublicCollectionResult = {
    ok: true,
    collection: {
      id: COLLECTION_ID,
      title: "Осенний цикл",
      description: null,
      poems: [{ id: "30000000-0000-4000-8000-000000000051", title: "Осенний сад" }],
    },
  };
  const COLLECTION_NOT_FOUND: PublicCollectionResult = { ok: false, reason: "not-found" };
  const COLLECTION_UNAVAILABLE: PublicCollectionResult = { ok: false, reason: "unavailable" };

  function trailFor(authorName?: PublicAuthorNameResult, collection?: PublicCollectionResult) {
    return buildTrail(COLLECTION_MATCH, authorName, undefined, undefined, undefined, collection);
  }

  // implements FR-6 of public-collections
  it("ends on the collection's title as the current item, after the author's name linking to the author page", () => {
    expect(trailFor(ANNA, COLLECTION_FOUND)).toEqual({
      kind: "shown",
      items: [
        HOME,
        AUTHORS,
        { kind: "link", label: "Анна Ахматова", href: `/authors/${ANNA_ID}` },
        { kind: "current", label: "Осенний цикл" },
      ],
    });
  });

  // implements FR-6 of public-collections
  it("shows no trail for an author that doesn't exist or isn't public, whatever the collection read says", () => {
    expect(trailFor(AUTHOR_NOT_FOUND, COLLECTION_FOUND)).toEqual({ kind: "none" });
    expect(trailFor(AUTHOR_NOT_FOUND, COLLECTION_NOT_FOUND)).toEqual({ kind: "none" });
    expect(trailFor(AUTHOR_NOT_FOUND, COLLECTION_UNAVAILABLE)).toEqual({ kind: "none" });
  });

  // implements FR-6 of public-collections
  it("shows no trail for a collection that isn't a visible collection of the author", () => {
    expect(trailFor(ANNA, COLLECTION_NOT_FOUND)).toEqual({ kind: "none" });
  });

  // implements FR-6 of public-collections: the page shows the error screen, so «Автор» is current, not a link
  it.each([
    ["found", COLLECTION_FOUND],
    ["not found", COLLECTION_NOT_FOUND],
    ["unavailable", COLLECTION_UNAVAILABLE],
  ])("ends on «Автор» as the current item when the author is unavailable and the collection is %s", (_name, collection) => {
    expect(trailFor(AUTHOR_UNAVAILABLE, collection)).toEqual({
      kind: "shown",
      items: [HOME, AUTHORS, { kind: "current", label: "Автор" }],
    });
  });

  // implements FR-6 of public-collections: the page shows the error screen, so the trail ends at the author
  it("ends on the author's name as the current item when the collection read is unavailable", () => {
    expect(trailFor(ANNA, COLLECTION_UNAVAILABLE)).toEqual({
      kind: "shown",
      items: [HOME, AUTHORS, { kind: "current", label: "Анна Ахматова" }],
    });
  });

  // implements FR-6 of public-collections
  it("shows no trail for a collection match that comes without its reads", () => {
    expect(trailFor(ANNA)).toEqual({ kind: "none" });
    expect(trailFor(undefined, COLLECTION_FOUND)).toEqual({ kind: "none" });
  });
});
