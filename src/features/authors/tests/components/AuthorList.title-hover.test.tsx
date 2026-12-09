import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AuthorList } from "../../components/AuthorList/AuthorList";

describe("AuthorList", () => {
  // implements FR-5 of vintage-design-upgrade (interaction-styling)
  it("turns every author's name link red on hover and on keyboard focus, with a colour transition", () => {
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

    for (const link of screen.getAllByRole("link")) {
      expect(link).toHaveClass("hover:text-title-hover", "focus-visible:text-title-hover", "transition-colors");
    }
  });
});
