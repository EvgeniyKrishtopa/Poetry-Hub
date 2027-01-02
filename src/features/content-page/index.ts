// Public API of the content-page feature: one Contentful `greeting` entry rendered as a page, by key. The page and its
// metadata reach server-only code, so a client import of either fails the build; the keys pass (ADR 0038).
export { ContentPage } from "./components/ContentPage/ContentPage";
export { getContentPageMetadata } from "./metadata/content-page-metadata";
export { CONTENT_PAGE_KEYS } from "./model/content-page.constants";
