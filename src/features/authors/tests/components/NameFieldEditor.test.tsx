import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { NameFieldEditor } from "../../components/NameFieldEditor/NameFieldEditor";

vi.mock("../../actions/author-profile.actions", () => ({
  saveNameAction: vi.fn(),
  deleteProfileFieldAction: vi.fn(),
}));

const SAVED_NAME = "Анна";

describe("NameFieldEditor", () => {
  // implements FR-3 of pre-deploy-bug-fixes: break-words would keep the flex item as wide as the whole word
  it("leaves the name's wrapping to the rule it inherits", () => {
    render(
      <NameFieldEditor
        field="first_name"
        savedValue={SAVED_NAME}
        disabled={false}
        onEditingChange={vi.fn()}
        onActionStart={vi.fn()}
        onActionEnd={vi.fn()}
      />,
    );

    expect(screen.getByText(SAVED_NAME)).not.toHaveClass("break-words");
  });
});
