import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { HomeHero } from "../../components/HomeHero/HomeHero";
import { HomeJoinCta } from "../../components/HomeJoinCta/HomeJoinCta";
import { getGreetingByKey } from "../../dal/home-greeting";
import { HERO_IMAGE_PATH, JOIN_GREETING_KEY } from "../../model/home.constants";
import { HERO_COPY, JOIN_COPY } from "../../model/home-messages";

vi.mock("@/features/authors", () => ({ AUTHORS_PATH: "/authors" }));
vi.mock("../../dal/home-greeting", () => ({ getGreetingByKey: vi.fn() }));

const GREETING = { key: JOIN_GREETING_KEY, title: "Join us", message: "Text." };

describe("home button variants", () => {
  // implements FR-9 of vintage-design-upgrade (interaction-styling)
  it("draws «Читать произведения» as copper and keeps «Стать автором» on the image variant", () => {
    render(<HomeHero banner={{ title: "Banner", text: "Text.", imageSrc: HERO_IMAGE_PATH }} />);

    expect(screen.getByRole("link", { name: HERO_COPY.readWorks })).toHaveClass("button", "copper");
    expect(screen.getByRole("link", { name: HERO_COPY.becomeAuthor })).toHaveClass("button", "onImage");
  });

  // implements FR-9 of vintage-design-upgrade (interaction-styling)
  it("draws the closing invitation as a copper button", async () => {
    vi.mocked(getGreetingByKey).mockResolvedValue({
      ok: true,
      greeting: GREETING,
    });
    const element = await HomeJoinCta();
    render(element);

    expect(screen.getByRole("link", { name: JOIN_COPY.button })).toHaveClass("button", "copper");
  });
});
