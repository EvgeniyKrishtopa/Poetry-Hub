// Public API of the authors feature, imported by route files and, server-side only, by the breadcrumbs
// feature (its titles, paths, and the author-name read) and the poem-management feature (the own public
// author read). The panels and the DAL reach server-only code, so a client import of them fails the build; a
// plain value, such as a path, passes (ADR 0038).
export { AccountPage } from "./components/AccountPage/AccountPage";
export { AuthorDirectory } from "./components/AuthorDirectory/AuthorDirectory";
export { AuthorEditorPanel } from "./components/AuthorEditorPanel/AuthorEditorPanel";
export { AuthorPage } from "./components/AuthorPage/AuthorPage";
export { AuthorsNavLink } from "./components/AuthorsNavLink/AuthorsNavLink";
export { HeroAuthorAction } from "./components/HeroAuthorAction/HeroAuthorAction";
export { getAuthorPageMetadata } from "./metadata/author-page-metadata";
export { getAuthorsPageMetadata } from "./metadata/authors-page-metadata";
export { getOwnPublicAuthor } from "./dal/own-public-author";
export { listPublicAuthors } from "./dal/public-authors";
export { getPublicAuthorName } from "./dal/public-author-name";
export { AUTHOR_EDITOR_PATH, AUTHORS_PATH } from "./model/author.constants";
export { authorPagePath } from "./model/author-page-path";
export { PAGE_TITLES as AUTHORS_PAGE_TITLES } from "./model/author-messages";
export { fullName } from "./model/full-name";
export type { PublicAuthor, PublicAuthorNameResult } from "./model/author.types";
