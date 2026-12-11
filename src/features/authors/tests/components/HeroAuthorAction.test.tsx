import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getSessionState } from "@/features/auth";
import { SESSION_STATE } from "@/shared/config/constants";

import { HeroAuthorAction } from "../../components/HeroAuthorAction/HeroAuthorAction";
import { HeroAuthorActionContent } from "../../components/HeroAuthorAction/HeroAuthorActionContent";
import { HeroAuthorActionView } from "../../components/HeroAuthorActionView/HeroAuthorActionView";
import { getMyAuthorProfile } from "../../dal/my-author-profile";
import { HERO_ACTION_LABELS } from "../../model/author-messages";

vi.mock("@/features/auth", () => ({ getSessionState: vi.fn() }));
vi.mock("../../dal/my-author-profile", () => ({ getMyAuthorProfile: vi.fn() }));

const ALL_LABELS = Object.values(HERO_ACTION_LABELS);
const SIGNED_IN = { state: SESSION_STATE.signedIn, userId: "user-1", aal: "aal1", amr: [] } as const;
const PROFILE = { id: "a1", firstName: "Анна", lastName: "Ахматова", about: null, photoUrl: null };

async function renderContent() {
  const content = await HeroAuthorActionContent();
  return render(content);
}

function expectOnlyLink(name: string, href: string) {
  const links = screen.getAllByRole("link");
  expect(links).toHaveLength(1);
  expect(links[0]).toHaveAccessibleName(name);
  expect(links[0]).toHaveAttribute("href", href);
  expect(links[0]).toHaveClass("button", "onImage", "lg", "col-start-1", "row-start-1");
  expect(links[0].parentElement).toHaveClass("grid");
}

describe("hero's second button", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getSessionState).mockResolvedValue(SIGNED_IN);
    vi.mocked(getMyAuthorProfile).mockResolvedValue({ ok: true, profile: PROFILE });
  });

  // implements FR-1 of ui-polish-and-theme-switcher
  it("invites a guest to join, with no profile read", async () => {
    vi.mocked(getSessionState).mockResolvedValue({ state: SESSION_STATE.signedOut });

    await renderContent();

    expectOnlyLink(HERO_ACTION_LABELS.join, "/login");
    expect(getMyAuthorProfile).not.toHaveBeenCalled();
  });

  // implements FR-1 of ui-polish-and-theme-switcher
  it.each([
    ["no profile", null],
    ["a profile without a last name", { ...PROFILE, lastName: null }],
  ])("offers the author profile to a signed-in reader with %s", async (_case, profile) => {
    vi.mocked(getMyAuthorProfile).mockResolvedValue({ ok: true, profile });

    await renderContent();

    expectOnlyLink(HERO_ACTION_LABELS.becomeAuthor, "/account/author");
  });

  // implements FR-1 of ui-polish-and-theme-switcher
  it("offers a public author to add a poem", async () => {
    await renderContent();

    expectOnlyLink(HERO_ACTION_LABELS.addPoem, "/account/poems/new");
  });

  // implements FR-1 of ui-polish-and-theme-switcher
  it("offers the author profile when the profile read fails", async () => {
    vi.mocked(getMyAuthorProfile).mockResolvedValue({ ok: false, failure: "unavailable" });

    await renderContent();

    expectOnlyLink(HERO_ACTION_LABELS.becomeAuthor, "/account/author");
  });

  // implements FR-1 of ui-polish-and-theme-switcher
  it("keeps the place empty when the session is unknown", async () => {
    vi.mocked(getSessionState).mockResolvedValue({ state: SESSION_STATE.unknown });

    const { container } = await renderContent();

    expect(screen.queryByRole("link")).toBeNull();
    expect(container.querySelectorAll("[aria-hidden='true']")).toHaveLength(ALL_LABELS.length);
    expect(getMyAuthorProfile).not.toHaveBeenCalled();
  });

  // implements FR-1, NFR-3 of ui-polish-and-theme-switcher: the room is held before the answer and for every answer
  it.each([null, "join", "becomeAuthor", "addPoem"] as const)("holds the room of all three labels for %s", (action) => {
    render(<HeroAuthorActionView action={action} />);

    for (const label of ALL_LABELS) {
      const sizer = screen.getAllByText(label).find((element) => element.getAttribute("aria-hidden") === "true");
      expect(sizer).toHaveClass("button", "lg", "invisible", "col-start-1", "row-start-1");
    }
  });

  // implements NFR-3 of ui-polish-and-theme-switcher
  it("shows the empty place while the session is being read", () => {
    vi.mocked(getSessionState).mockReturnValue(new Promise(() => {}));

    const { container } = render(<HeroAuthorAction />);

    expect(screen.queryByRole("link")).toBeNull();
    expect(container.querySelectorAll("[aria-hidden='true']")).toHaveLength(ALL_LABELS.length);
  });
});
