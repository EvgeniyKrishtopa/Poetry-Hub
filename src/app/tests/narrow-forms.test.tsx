import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import AdminVerifyRoutePage from "../(authorized)/admin/verify/page";
import ResetPasswordRoute from "../(public)/reset-password/page";

// Stand-ins for the feature screens: only the routes' own layout is under test.
vi.mock("@/features/auth", () => ({
  RESET_STATUS_PARAM: "status",
  ResetPasswordPage: () => <section>narrow form</section>,
  getResetPasswordPageMetadata: () => ({}),
}));
vi.mock("@/features/admin", () => ({ AdminVerifyPage: () => <section>narrow form</section> }));

const NO_PARAMS = Promise.resolve({});

describe("narrow forms at the column's left edge", () => {
  // implements FR-6 of responsive-header-and-layout-polish
  it.each([
    ["/reset-password", <ResetPasswordRoute key="reset" params={NO_PARAMS} searchParams={NO_PARAMS} />],
    ["/admin/verify", <AdminVerifyRoutePage key="verify" />],
  ])("keeps the form of %s narrow and not centred", (_path, route) => {
    render(route);

    const form = screen.getByText("narrow form").parentElement;
    expect(form).toHaveClass("max-w-sm");
    expect(form).not.toHaveClass("mx-auto");
  });
});
