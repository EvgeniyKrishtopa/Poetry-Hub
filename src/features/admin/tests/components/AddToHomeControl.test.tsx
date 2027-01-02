import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getSessionState } from "@/features/auth";

import { AddToHomeControlContent } from "../../components/AddToHomeControl/AddToHomeControlContent";
import { readAdminAccess } from "../../dal/admin-access";
import { checkMayModerateAuthor } from "../../dal/admin-check";
import { listHomeEntries } from "../../dal/home-rpc";
import { ADD_TO_HOME_COPY } from "../../model/admin-messages";
import type { HomeEntry, HomeEntryKind } from "../../model/home-entry.types";

vi.mock("@/features/auth", () => ({ getSessionState: vi.fn() }));
vi.mock("../../dal/admin-access", () => ({ readAdminAccess: vi.fn() }));
vi.mock("../../dal/admin-check", () => ({ checkMayModerateAuthor: vi.fn() }));
vi.mock("../../dal/home-rpc", () => ({ listHomeEntries: vi.fn() }));
vi.mock("../../actions/add-home-poem.actions", () => ({ addHomePoemAction: vi.fn() }));
vi.mock("../../actions/add-home-author.actions", () => ({ addHomeAuthorAction: vi.fn() }));
vi.mock("../../actions/replace-home-entry.actions", () => ({ replaceHomeEntryAction: vi.fn() }));

const SIGNED_IN = { state: "signed-in", userId: "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b", aal: "aal1", amr: [] } as const;
const POEM_ID = "30000000-0000-4000-8000-000000000051";
const OTHER_POEM_ID = "30000000-0000-4000-8000-000000000052";
const PROFILE_ID = "11111111-2222-4333-8444-555555555555";

const EMPTY_LISTS = { ok: true, poems: [], authors: [] } as const;

function chosen(kind: HomeEntryKind, id: string, shown = true): HomeEntry {
  return { kind, id, position: 1, shown, label: "Осень", authorName: kind === "poem" ? "Анна Лис" : null };
}

const addButton = () => screen.queryByRole("button", { name: ADD_TO_HOME_COPY.button });

beforeEach(() => vi.mocked(listHomeEntries).mockResolvedValue(EMPTY_LISTS));
afterEach(() => vi.clearAllMocks());

describe("AddToHomeControlContent", () => {
  // implements FR-8 of home-page-sections
  it("shows the button to a signed-in admin, asking only the per-request admin answer", async () => {
    vi.mocked(getSessionState).mockResolvedValue(SIGNED_IN);
    vi.mocked(readAdminAccess).mockResolvedValue("admin");

    render(await AddToHomeControlContent({ kind: "poem", id: POEM_ID }));

    expect(readAdminAccess).toHaveBeenCalledExactlyOnceWith(SIGNED_IN);
    expect(addButton()).toBeInTheDocument();
  });

  // implements FR-8 of pre-deploy-security-hardening; FR-8 of home-page-sections
  it("renders nothing for an admin who has not verified the second factor", async () => {
    vi.mocked(getSessionState).mockResolvedValue(SIGNED_IN);
    vi.mocked(readAdminAccess).mockResolvedValue("needs-second-factor");

    expect(await AddToHomeControlContent({ kind: "poem", id: POEM_ID })).toBeNull();
  });

  // implements FR-8 of home-page-sections
  it("never asks whether the reader may moderate the author, so an admin's own content gets the button too", async () => {
    vi.mocked(getSessionState).mockResolvedValue(SIGNED_IN);
    vi.mocked(readAdminAccess).mockResolvedValue("admin");
    vi.mocked(checkMayModerateAuthor).mockResolvedValue({ ok: true, mayModerate: false });

    render(await AddToHomeControlContent({ kind: "poem", id: POEM_ID }));

    expect(checkMayModerateAuthor).not.toHaveBeenCalled();
    expect(addButton()).toBeInTheDocument();
  });

  // implements FR-8 of home-page-sections
  it("shows it for an author the same way", async () => {
    vi.mocked(getSessionState).mockResolvedValue(SIGNED_IN);
    vi.mocked(readAdminAccess).mockResolvedValue("admin");

    render(await AddToHomeControlContent({ kind: "author", id: PROFILE_ID }));

    expect(addButton()).toBeInTheDocument();
  });

  // implements FR-8 of home-page-sections
  it("renders nothing for a signed-in reader who is not an admin, or whose check can't be read", async () => {
    vi.mocked(getSessionState).mockResolvedValue(SIGNED_IN);

    vi.mocked(readAdminAccess).mockResolvedValueOnce("not-admin");
    expect(await AddToHomeControlContent({ kind: "poem", id: POEM_ID })).toBeNull();

    vi.mocked(readAdminAccess).mockResolvedValueOnce("unavailable");
    expect(await AddToHomeControlContent({ kind: "poem", id: POEM_ID })).toBeNull();
  });

  // implements FR-8 of home-page-sections
  it("renders nothing and asks no admin check for a guest", async () => {
    vi.mocked(getSessionState).mockResolvedValue({ state: "signed-out" });

    expect(await AddToHomeControlContent({ kind: "poem", id: POEM_ID })).toBeNull();
    expect(readAdminAccess).not.toHaveBeenCalled();
  });

  // implements FR-8 of home-page-sections
  it("renders nothing when the session can't be read, since the shared answer reads that as unavailable", async () => {
    vi.mocked(getSessionState).mockResolvedValue({ state: "unknown" });
    vi.mocked(readAdminAccess).mockResolvedValue("unavailable");

    expect(await AddToHomeControlContent({ kind: "poem", id: POEM_ID })).toBeNull();
    expect(readAdminAccess).toHaveBeenCalledExactlyOnceWith({ state: "unknown" });
  });
});

describe("AddToHomeControlContent and the home list", () => {
  beforeEach(() => {
    vi.mocked(getSessionState).mockResolvedValue(SIGNED_IN);
    vi.mocked(readAdminAccess).mockResolvedValue("admin");
  });

  // implements FR-7 of collapsible-collections-and-polish
  it("renders nothing for a chosen poem", async () => {
    vi.mocked(listHomeEntries).mockResolvedValue({ ...EMPTY_LISTS, poems: [chosen("poem", POEM_ID)] });

    const { container } = render(await AddToHomeControlContent({ kind: "poem", id: POEM_ID }));

    expect(container).toBeEmptyDOMElement();
  });

  // implements FR-7 of collapsible-collections-and-polish
  it("renders nothing for a chosen author", async () => {
    vi.mocked(listHomeEntries).mockResolvedValue({ ...EMPTY_LISTS, authors: [chosen("author", PROFILE_ID)] });

    const { container } = render(await AddToHomeControlContent({ kind: "author", id: PROFILE_ID }));

    expect(container).toBeEmptyDOMElement();
  });

  // implements FR-7 of collapsible-collections-and-polish
  it("counts an entry the home page does not show as chosen", async () => {
    vi.mocked(listHomeEntries).mockResolvedValue({ ...EMPTY_LISTS, poems: [chosen("poem", POEM_ID, false)] });

    const { container } = render(await AddToHomeControlContent({ kind: "poem", id: POEM_ID }));

    expect(container).toBeEmptyDOMElement();
  });

  // implements FR-7 of collapsible-collections-and-polish
  it("shows the button when only other entries are chosen, the poem's author among them", async () => {
    vi.mocked(listHomeEntries).mockResolvedValue({
      ok: true,
      poems: [chosen("poem", OTHER_POEM_ID)],
      authors: [chosen("author", PROFILE_ID)],
    });

    render(await AddToHomeControlContent({ kind: "poem", id: POEM_ID }));

    expect(addButton()).toBeInTheDocument();
  });

  // implements FR-7 of collapsible-collections-and-polish
  it("shows a working button when the list can't be read", async () => {
    vi.mocked(listHomeEntries).mockResolvedValue({ ok: false, failure: "unavailable" });

    render(await AddToHomeControlContent({ kind: "poem", id: POEM_ID }));

    expect(addButton()).toBeEnabled();
  });

  // implements FR-7 of collapsible-collections-and-polish
  it("reads the list once for an admin", async () => {
    await AddToHomeControlContent({ kind: "poem", id: POEM_ID });

    expect(listHomeEntries).toHaveBeenCalledOnce();
  });

  // implements FR-7 of collapsible-collections-and-polish
  it("does not read the list for a guest", async () => {
    vi.mocked(getSessionState).mockResolvedValue({ state: "signed-out" });

    await AddToHomeControlContent({ kind: "poem", id: POEM_ID });

    expect(listHomeEntries).not.toHaveBeenCalled();
  });

  // implements FR-7 of collapsible-collections-and-polish
  it.each(["not-admin", "needs-second-factor", "unavailable"] as const)(
    "does not read the list for a signed-in reader whose admin check says %s",
    async (access) => {
      vi.mocked(readAdminAccess).mockResolvedValue(access);

      await AddToHomeControlContent({ kind: "poem", id: POEM_ID });

      expect(listHomeEntries).not.toHaveBeenCalled();
    },
  );
});
