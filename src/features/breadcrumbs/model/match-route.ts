import { AUTHOR_EDITOR_PATH, AUTHORS_PAGE_TITLES, AUTHORS_PATH } from "@/features/authors";
import {
  COLLECTION_EDIT_SEGMENT,
  COLLECTION_POEMS_SEGMENT,
  COLLECTION_TRAIL_LABELS,
  COLLECTIONS_SEGMENT,
  NEW_COLLECTION_PATH,
} from "@/features/collection-management";
import { PUBLIC_COLLECTIONS_SEGMENT } from "@/features/collections";
import { EDIT_SEGMENT, POEM_MANAGEMENT_TRAIL_LABELS } from "@/features/poem-management";
import { POEMS_SEGMENT } from "@/features/poems";
import {
  ACCOUNT_PATH,
  ADMIN_HOME_PATH,
  ADMIN_PATH,
  ADMIN_VERIFY_PATH,
  ADMIN_VIOLATIONS_PATH,
  NEW_POEM_PATH,
  POEM_MANAGEMENT_PATH,
  RESET_PASSWORD_PATH,
  SIGN_IN_PATH,
  SIGN_UP_PATH,
} from "@/shared/config/account-paths";
import { ABOUT_PATH, PRIVACY_PATH } from "@/shared/config/constants";

import type { BreadcrumbItem, RouteMatch } from "./breadcrumb.types";
import { BREADCRUMB_LABELS } from "./breadcrumbs-messages";

interface RouteRow {
  readonly path: string;
  readonly label: string;
  /** The trail goes from home straight to this page: no row above it by path is its parent. */
  readonly standalone?: boolean;
}

/**
 * Every page with a fixed trail, written against the named path constants so a renamed path moves the
 * trail with it. Home has no row: `buildTrail` adds «Главная». A row is a parent of every path under it.
 */
export const STATIC_ROUTES: readonly RouteRow[] = [
  { path: AUTHORS_PATH, label: AUTHORS_PAGE_TITLES.authors },
  { path: ACCOUNT_PATH, label: AUTHORS_PAGE_TITLES.account },
  { path: AUTHOR_EDITOR_PATH, label: AUTHORS_PAGE_TITLES.authorEditor },
  { path: POEM_MANAGEMENT_PATH, label: POEM_MANAGEMENT_TRAIL_LABELS.list },
  { path: NEW_POEM_PATH, label: POEM_MANAGEMENT_TRAIL_LABELS.newPoem },
  { path: NEW_COLLECTION_PATH, label: COLLECTION_TRAIL_LABELS.newCollection },
  { path: SIGN_IN_PATH, label: BREADCRUMB_LABELS.signIn },
  { path: SIGN_UP_PATH, label: BREADCRUMB_LABELS.signUp },
  { path: RESET_PASSWORD_PATH, label: BREADCRUMB_LABELS.resetPassword },
  { path: ABOUT_PATH, label: BREADCRUMB_LABELS.about },
  { path: PRIVACY_PATH, label: BREADCRUMB_LABELS.privacyPolicy },
  // The slot page shows this trail to an admin only (admin-moderation design D14).
  { path: ADMIN_PATH, label: BREADCRUMB_LABELS.admin },
  { path: ADMIN_VIOLATIONS_PATH, label: BREADCRUMB_LABELS.adminViolations },
  { path: ADMIN_HOME_PATH, label: BREADCRUMB_LABELS.adminHome },
  { path: ADMIN_VERIFY_PATH, label: BREADCRUMB_LABELS.adminVerifyCode, standalone: true },
  // Not a URL: the label of the same page before a factor exists, picked by the slot.
  { path: `${ADMIN_VERIFY_PATH}/setup`, label: BREADCRUMB_LABELS.adminVerifySetup, standalone: true },
];

const AUTHOR_PAGE_PREFIX = `${AUTHORS_PATH}/`;

const OWN_POEM_PREFIX = `${POEM_MANAGEMENT_PATH}/`;

const OWN_COLLECTION_PREFIX = `${POEM_MANAGEMENT_PATH}/${COLLECTIONS_SEGMENT}/`;

const NO_MATCH: RouteMatch = { kind: "none" };

function isParentPath(parent: string, path: string): boolean {
  return path.startsWith(`${parent}/`);
}

/**
 * The dynamic rows, over the segments after the author directory: `[id]` is the author page,
 * `[id, "poems", poemId]` one poem, and `[id, "collections", collectionId]` one collection; anything else,
 * `[id, "poems"]` and `[id, "collections"]` included, has no trail.
 */
function matchAuthorRoute(path: string): RouteMatch {
  if (!path.startsWith(AUTHOR_PAGE_PREFIX)) return NO_MATCH;

  const [authorId, section, itemId, ...extra] = path.slice(AUTHOR_PAGE_PREFIX.length).split("/");
  if (authorId === undefined || authorId === "" || extra.length > 0) return NO_MATCH;
  if (section === undefined) return { kind: "author", id: authorId };
  if (itemId === undefined || itemId === "") return NO_MATCH;
  switch (section) {
    case POEMS_SEGMENT:
      return { kind: "author-poem", authorId, poemId: itemId };
    case PUBLIC_COLLECTIONS_SEGMENT:
      return { kind: "author-collection", authorId, collectionId: itemId };
    default:
      return NO_MATCH;
  }
}

/**
 * The owner's page of one poem, `[poemId]` after the management path (design D10), and its edit page,
 * `[poemId, "edit"]` (edit-poem D12). Any id segment matches: the add form's own row wins before this, and
 * a malformed id reads as not-found, so no trail.
 */
function matchOwnPoemRoute(path: string): RouteMatch {
  if (!path.startsWith(OWN_POEM_PREFIX)) return NO_MATCH;

  const [poemId, section, ...extra] = path.slice(OWN_POEM_PREFIX.length).split("/");
  if (poemId === undefined || poemId === "" || extra.length > 0) return NO_MATCH;
  if (section === undefined) return { kind: "own-poem", poemId };
  return section === EDIT_SEGMENT ? { kind: "own-poem-edit", poemId } : NO_MATCH;
}

/**
 * The owner's page of one collection, `[collectionId]` after the collections path, its edit page,
 * `[collectionId, "edit"]` (design D11), and its poems page, `[collectionId, "poems"]` (add-poems-to-collections
 * D11). Checked before the poem rows, which would read `collections` as a poem id. The create page's own row wins
 * before this; a malformed id reads as not-found, so no trail.
 */
function matchOwnCollectionRoute(path: string): RouteMatch {
  if (!path.startsWith(OWN_COLLECTION_PREFIX)) return NO_MATCH;

  const [collectionId, section, ...extra] = path.slice(OWN_COLLECTION_PREFIX.length).split("/");
  if (collectionId === undefined || collectionId === "" || extra.length > 0) return NO_MATCH;
  switch (section) {
    case undefined:
      return { kind: "own-collection", collectionId };
    case COLLECTION_EDIT_SEGMENT:
      return { kind: "own-collection-edit", collectionId };
    case COLLECTION_POEMS_SEGMENT:
      return { kind: "own-collection-poems", collectionId };
    default:
      return NO_MATCH;
  }
}

/** Maps a URL's segments to its trail by the route table; anything not in the table is `none`. */
export function matchRoute(segments: readonly string[]): RouteMatch {
  const path = `/${segments.join("/")}`;

  const row = STATIC_ROUTES.find((route) => route.path === path);
  if (row !== undefined) {
    const parentRows = row.standalone ? [] : STATIC_ROUTES.filter((route) => isParentPath(route.path, path));
    const parents: BreadcrumbItem[] = parentRows.map((route) => ({ kind: "link", label: route.label, href: route.path }));
    return { kind: "static", items: [...parents, { kind: "current", label: row.label }] };
  }

  const ownCollection = matchOwnCollectionRoute(path);
  if (ownCollection.kind !== "none") return ownCollection;
  const ownPoem = matchOwnPoemRoute(path);
  if (ownPoem.kind !== "none") return ownPoem;
  return matchAuthorRoute(path);
}
