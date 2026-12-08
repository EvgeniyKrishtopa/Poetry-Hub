import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CreateCollectionLink } from "../../components/CreateCollectionLink/CreateCollectionLink";
import { COLLECTION_LIST_COPY } from "../../model/collection-management-messages";
import { NEW_COLLECTION_PATH } from "../../model/collection-paths";

describe("CreateCollectionLink", () => {
  // implements FR-6 of responsive-header-and-layout-polish
  it("leads to the create page and is pulled out when its row stacks", () => {
    render(<CreateCollectionLink />);

    const link = screen.getByRole("link", { name: COLLECTION_LIST_COPY.createLink });
    expect(link).toHaveAttribute("href", NEW_COLLECTION_PATH);
    expect(link).toHaveClass("ghost", "edgeStacked");
  });
});
