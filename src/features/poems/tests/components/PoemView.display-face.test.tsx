import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PoemView } from "../../components/PoemView/PoemView";
import { AUTUMN_GARDEN } from "../poem-fixtures";

const DISPLAY_FACE_CLASS = "font-display";

describe("PoemView", () => {
  // implements FR-4 of vintage-design-upgrade (visual-identity): the title is a level-1 heading, so the base rule
  // gives it the display face, while the stanzas and the footer carry no display-face class and stay in Noto Sans
  it("puts the title in an h1 and keeps the stanzas and the footer out of the display face", () => {
    const { container } = render(<PoemView poem={AUTUMN_GARDEN} genre={{ kind: "named", name: "Лирика" }} />);

    expect(screen.getByRole("heading", { level: 1, name: "Осенний сад" })).toBeInTheDocument();
    expect(container.querySelectorAll("p")).not.toHaveLength(0);
    for (const stanza of container.querySelectorAll("p")) expect(stanza).not.toHaveClass(DISPLAY_FACE_CLASS);
    expect(container.querySelector("article > footer")).not.toHaveClass(DISPLAY_FACE_CLASS);
    expect(container.querySelector(`.${DISPLAY_FACE_CLASS}`)).toBeNull();
  });
});
