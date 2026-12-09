import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useConnectionStatus } from "@/shared/lib/network/use-connection-status";

import { EditPoemButton } from "../../components/EditPoemButton/EditPoemButton";
import { NewPoemForm } from "../../components/NewPoemForm/NewPoemForm";
import { EDIT_POEM_COPY, POEM_MANAGEMENT_COPY } from "../../model/poem-management-messages";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../actions/create-poem.actions", () => ({
  createPoemAction: vi.fn(),
}));
vi.mock("@/shared/lib/network/use-connection-status", () => ({
  useConnectionStatus: vi.fn(),
}));

describe("poem management button variants", () => {
  // implements FR-8 of vintage-design-upgrade (interaction-styling)
  it("draws the edit action as an outline button", () => {
    render(<EditPoemButton poemId="30000000-0000-4000-8000-000000000021" />);

    expect(screen.getByRole("link", { name: EDIT_POEM_COPY.open })).toHaveClass("button", "outline");
  });

  // implements FR-9 of vintage-design-upgrade (interaction-styling)
  it("draws the submit that creates a poem as a copper button", () => {
    vi.mocked(useConnectionStatus).mockReturnValue("online");
    render(<NewPoemForm genres={[]} />);

    expect(screen.getByRole("button", { name: POEM_MANAGEMENT_COPY.submit })).toHaveClass("button", "copper");
  });
});
