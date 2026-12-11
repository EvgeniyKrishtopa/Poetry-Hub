import { readFileSync } from "node:fs";

import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HomeJoinCta } from "../../components/HomeJoinCta/HomeJoinCta";
import { getGreetingByKey } from "../../dal/home-greeting";
import { JOIN_GREETING_KEY } from "../../model/home.constants";
import { JOIN_COPY } from "../../model/home-messages";

vi.mock("../../dal/home-greeting", () => ({ getGreetingByKey: vi.fn() }));

const CMS_GREETING = { key: JOIN_GREETING_KEY, title: "Join from the CMS", message: "Text from the CMS." };

async function renderJoinCta() {
  const element = await HomeJoinCta();
  return render(element);
}

describe("HomeJoinCta", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getGreetingByKey).mockResolvedValue({ ok: true, greeting: CMS_GREETING });
  });

  // implements FR-8 of responsive-header-and-layout-polish
  it("pads its frame with the page's vertical padding and the block gap at the sides", async () => {
    await renderJoinCta();

    const frame = screen.getByRole("heading", { level: 2 }).parentElement;
    expect(frame).toHaveClass("px-block", "py-page-y");
  });

  // implements FR-6 of responsive-header-and-layout-polish: the edges themselves are checked in a browser
  it("lets its frame span the screen below the page column's width, with no side borders or corners", async () => {
    await renderJoinCta();

    const frame = screen.getByRole("heading", { level: 2 }).parentElement;
    expect(frame).toHaveClass("max-[896px]:-mx-page-x", "max-[896px]:rounded-none", "max-[896px]:border-x-0");
  });

  // implements FR-11 of ui-polish-and-theme-switcher (home-sections): the frame stands out on either band
  it("fills its frame with the card colour inside a copper-tinted border", async () => {
    await renderJoinCta();

    const frame = screen.getByRole("heading", { level: 2 }).parentElement;
    const css = readFileSync("src/features/home/components/HomeJoinCta/HomeJoinCta.module.css", "utf8");
    expect(frame).toHaveClass("frame", "border", "rounded-[14px]");
    expect(css).toMatch(/\.frame\s*{[^}]*background:\s*var\(--card-bg\)/);
    expect(css).toMatch(/\.frame\s*{[^}]*border-color:\s*color-mix\(in srgb, var\(--color-accent\) 38%, var\(--color-border\)\)/);
  });

  // implements FR-6 of home-contentful-content
  it("reads the closing key and shows the CMS heading and text, and its button leads to /signup", async () => {
    await renderJoinCta();

    expect(getGreetingByKey).toHaveBeenCalledWith(JOIN_GREETING_KEY);
    expect(screen.getByRole("heading", { level: 2, name: CMS_GREETING.title })).toBeInTheDocument();
    expect(screen.getByText(CMS_GREETING.message)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: JOIN_COPY.button })).toHaveAttribute("href", "/signup");
  });

  // implements FR-6 of home-contentful-content
  it("shows the static copy when the read fails", async () => {
    vi.mocked(getGreetingByKey).mockResolvedValue({ ok: false, reason: "network" });

    await renderJoinCta();

    expect(screen.getByRole("heading", { level: 2, name: JOIN_COPY.heading })).toBeInTheDocument();
    expect(screen.getByText(JOIN_COPY.text)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: JOIN_COPY.button })).toHaveAttribute("href", "/signup");
  });

  // implements FR-8 of home-contentful-content
  it("splits blank-line-separated blocks into paragraphs and keeps single line breaks", async () => {
    vi.mocked(getGreetingByKey).mockResolvedValue({
      ok: true,
      greeting: { ...CMS_GREETING, message: "Line one\nLine two\n\nSecond paragraph" },
    });

    const { container } = await renderJoinCta();

    const paragraphs = container.querySelectorAll("p");
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0].textContent).toBe("Line one\nLine two");
    expect(paragraphs[1].textContent).toBe("Second paragraph");
  });

  // implements FR-8 of home-contentful-content
  it("renders Markdown and HTML literally", async () => {
    vi.mocked(getGreetingByKey).mockResolvedValue({
      ok: true,
      greeting: { ...CMS_GREETING, message: "**Bold** <b>tag</b>" },
    });

    const { container } = await renderJoinCta();

    expect(screen.getByText("**Bold** <b>tag</b>")).toBeInTheDocument();
    expect(container.querySelector("b, strong")).toBeNull();
  });
});
