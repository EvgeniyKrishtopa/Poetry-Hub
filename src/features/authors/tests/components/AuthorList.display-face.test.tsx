import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AuthorList } from "../../components/AuthorList/AuthorList";

describe("AuthorList", () => {
  // implements FR-4 of vintage-design-upgrade (visual-identity)
  it("draws every author's name link in the display face", () => {
    render(
      <AuthorList
        result={{
          ok: true,
          authors: [
            { id: "a1", firstName: "Анна", lastName: "Ахматова", about: null, photoUrl: null },
            { id: "a2", firstName: "Борис", lastName: "Пастернак", about: null, photoUrl: null },
          ],
        }}
      />,
    );

    for (const link of screen.getAllByRole("link")) expect(link).toHaveClass("font-display");
  });
});
