import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AuthorCard } from "../../components/AuthorCard/AuthorCard";
import { HomeLatestWorks } from "../../components/HomeLatestWorks/HomeLatestWorks";
import { SectionHeading } from "../../components/SectionHeading/SectionHeading";
import { WorkCard } from "../../components/WorkCard/WorkCard";

const FOCUS_RING_CLASSES = ["focus-visible:outline-2", "focus-visible:outline-offset-2", "focus-visible:outline-accent"];
const CARD_HOVER_CLASSES = ["group-hover:text-title-hover", "group-focus-visible:text-title-hover", "transition-colors"];

describe("home title hover", () => {
  // implements FR-5 of vintage-design-upgrade (interaction-styling)
  it("turns a featured card's title red from the card's hover and focus, and leaves the author name muted", () => {
    render(
      <WorkCard work={{ id: "p1", title: "Ночной вокзал", authorName: "Анна Ахматова", href: "/authors/a/poems/p", coverUrl: null }} />,
    );

    expect(screen.getByRole("link")).toHaveClass("group", ...FOCUS_RING_CLASSES);
    expect(screen.getByText("Ночной вокзал")).toHaveClass(...CARD_HOVER_CLASSES);
    expect(screen.getByText("Анна Ахматова")).toHaveClass("text-muted");
    expect(screen.getByText("Анна Ахматова").className).not.toMatch(/title-hover/);
  });

  // implements FR-5 of vintage-design-upgrade (interaction-styling)
  it("turns an author card's name red from the card's hover and focus, and leaves the description muted", () => {
    render(<AuthorCard author={{ id: "a1", name: "Борис Пастернак", href: "/authors/a1", photoUrl: null, description: "Поэт" }} />);

    expect(screen.getByRole("link")).toHaveClass("group", ...FOCUS_RING_CLASSES);
    expect(screen.getByText("Борис Пастернак")).toHaveClass(...CARD_HOVER_CLASSES);
    expect(screen.getByText("Поэт").className).not.toMatch(/title-hover/);
  });

  // implements FR-5 of vintage-design-upgrade (interaction-styling)
  it("turns a latest publication's title link red on hover and on keyboard focus", () => {
    render(
      <HomeLatestWorks
        result={{ ok: true, items: [{ id: "p1", title: "Осенний сад", authorName: "Анна Ахматова", href: "/authors/a/poems/p" }] }}
      />,
    );

    expect(screen.getByRole("link", { name: "Осенний сад" })).toHaveClass(
      "hover:text-title-hover",
      "focus-visible:text-title-hover",
      "transition-colors",
    );
  });
});

describe("home card and heading accents", () => {
  // implements FR-10 of vintage-design-upgrade (interaction-styling)
  it("puts the rule on a default-size heading and none on the closing invitation's large one", () => {
    render(
      <>
        <SectionHeading>Избранное</SectionHeading>
        <SectionHeading size="large">Присоединяйтесь</SectionHeading>
      </>,
    );

    const [regular, large] = screen.getAllByRole("heading", { level: 2 });
    expect(regular.className).toMatch(/ruled/);
    expect(large.className).not.toMatch(/ruled/);
  });
});
