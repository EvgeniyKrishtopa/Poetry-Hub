import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useConnectionStatus } from "@/shared/lib/network/use-connection-status";

import { EditCollectionButton } from "../../components/EditCollectionButton/EditCollectionButton";
import { NewCollectionForm } from "../../components/NewCollectionForm/NewCollectionForm";
import { COLLECTION_PAGE_COPY, NEW_COLLECTION_COPY } from "../../model/collection-management-messages";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("../../actions/create-collection.actions", () => ({
  createCollectionAction: vi.fn(),
}));
vi.mock("@/shared/lib/network/use-connection-status", () => ({
  useConnectionStatus: vi.fn(),
}));

describe("collection management button variants", () => {
  // implements FR-8 of vintage-design-upgrade (interaction-styling)
  it("draws the edit action as an outline button", () => {
    render(<EditCollectionButton collectionId="40000000-0000-4000-8000-000000000001" />);

    expect(screen.getByRole("link", { name: COLLECTION_PAGE_COPY.edit })).toHaveClass("button", "outline");
  });

  // implements FR-9 of vintage-design-upgrade (interaction-styling)
  it("draws the submit that creates a collection as a copper button", () => {
    vi.mocked(useConnectionStatus).mockReturnValue("online");
    render(<NewCollectionForm />);

    expect(screen.getByRole("button", { name: NEW_COLLECTION_COPY.submit })).toHaveClass("button", "copper");
  });
});
