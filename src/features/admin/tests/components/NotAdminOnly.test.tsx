import { render, screen } from "@testing-library/react";
import { Suspense } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getSessionState } from "@/features/auth";

import { NotAdminOnly } from "../../components/NotAdminOnly/NotAdminOnly";
import { NotAdminOnlyContent } from "../../components/NotAdminOnly/NotAdminOnlyContent";
import { checkIsAdmin } from "../../dal/admin-check";

vi.mock("@/features/auth", () => ({ getSessionState: vi.fn() }));
vi.mock("../../dal/admin-check", () => ({ checkIsAdmin: vi.fn() }));

const SIGNED_IN = {
  state: "signed-in",
  userId: "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b",
  aal: "aal2",
  amr: [],
} as const;
const PASSWORD_ONLY = { ...SIGNED_IN, aal: "aal1" } as const;

const CHILD_TEXT = "not for the admin";
const child = <p>{CHILD_TEXT}</p>;

afterEach(() => vi.clearAllMocks());

describe("NotAdminOnlyContent", () => {
  // implements FR-1, FR-3 of add-web-analytics
  it("renders its children for a guest and asks no RPC", async () => {
    vi.mocked(getSessionState).mockResolvedValue({ state: "signed-out" });

    render(await NotAdminOnlyContent({ children: child }));

    expect(screen.getByText(CHILD_TEXT)).toBeInTheDocument();
    expect(checkIsAdmin).not.toHaveBeenCalled();
  });

  // implements FR-1 of add-web-analytics
  it("renders its children for a signed-in reader", async () => {
    vi.mocked(getSessionState).mockResolvedValue(PASSWORD_ONLY);
    vi.mocked(checkIsAdmin).mockResolvedValue({ ok: true, isAdmin: false });

    render(await NotAdminOnlyContent({ children: child }));

    expect(screen.getByText(CHILD_TEXT)).toBeInTheDocument();
  });

  // implements FR-3 of add-web-analytics
  it.each([
    ["an admin", SIGNED_IN],
    ["an admin without the second factor", PASSWORD_ONLY],
  ])("renders nothing for %s", async (_who, session) => {
    vi.mocked(getSessionState).mockResolvedValue(session);
    vi.mocked(checkIsAdmin).mockResolvedValue({ ok: true, isAdmin: true });

    expect(await NotAdminOnlyContent({ children: child })).toBeNull();
  });

  // implements FR-3 of add-web-analytics
  it("renders nothing when the session cannot be read", async () => {
    vi.mocked(getSessionState).mockResolvedValue({ state: "unknown" });

    expect(await NotAdminOnlyContent({ children: child })).toBeNull();
  });

  // implements FR-3 of add-web-analytics
  it("renders nothing when the admin check is unavailable", async () => {
    vi.mocked(getSessionState).mockResolvedValue(SIGNED_IN);
    vi.mocked(checkIsAdmin).mockResolvedValue({ ok: false, failure: "unavailable" });

    expect(await NotAdminOnlyContent({ children: child })).toBeNull();
  });
});

describe("NotAdminOnly", () => {
  // implements NFR-2 of add-web-analytics: the session is read inside the gate's own boundary
  it("wraps the check in its own boundary with an empty fallback", () => {
    const element = NotAdminOnly({ children: child });

    expect(element.type).toBe(Suspense);
    expect(element.props.fallback).toBeNull();
    // Without the check itself inside, every test above would still pass while the admin was counted.
    expect(element.props.children.type).toBe(NotAdminOnlyContent);
    expect(element.props.children.props.children).toBe(child);
  });
});
