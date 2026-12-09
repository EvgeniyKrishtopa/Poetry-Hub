import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AuthorCard } from "../../components/AuthorCard/AuthorCard";
import { HomeLatestWorks } from "../../components/HomeLatestWorks/HomeLatestWorks";
import { WorkCard } from "../../components/WorkCard/WorkCard";

const DISPLAY_FACE_CLASS = "font-display";

describe("home titles and names", () => {
  // implements FR-4 of vintage-design-upgrade (visual-identity)
  it("draws a featured card's title in the display face and its small author name in the text face", () => {
    render(
      <WorkCard work={{ id: "p1", title: "Ночной вокзал", authorName: "Анна Ахматова", href: "/authors/a/poems/p", coverUrl: null }} />,
    );

    expect(screen.getByText("Ночной вокзал")).toHaveClass(DISPLAY_FACE_CLASS);
    expect(screen.getByText("Анна Ахматова")).not.toHaveClass(DISPLAY_FACE_CLASS);
  });

  // implements FR-4 of vintage-design-upgrade (visual-identity)
  it("draws an author card's name in the display face and its description in the text face", () => {
    render(<AuthorCard author={{ id: "a1", name: "Борис Пастернак", href: "/authors/a1", photoUrl: null, description: "Поэт" }} />);

    expect(screen.getByText("Борис Пастернак")).toHaveClass(DISPLAY_FACE_CLASS);
    expect(screen.getByText("Поэт")).not.toHaveClass(DISPLAY_FACE_CLASS);
  });

  // implements FR-4 of vintage-design-upgrade (visual-identity)
  it("draws a latest publication's title link in the display face and its author name in the text face", () => {
    render(
      <HomeLatestWorks
        result={{ ok: true, items: [{ id: "p1", title: "Осенний сад", authorName: "Анна Ахматова", href: "/authors/a/poems/p" }] }}
      />,
    );

    expect(screen.getByRole("link", { name: "Осенний сад" })).toHaveClass(DISPLAY_FACE_CLASS);
    expect(screen.getByText("Анна Ахматова")).not.toHaveClass(DISPLAY_FACE_CLASS);
  });
});
