import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { THEME_ATTRIBUTE } from "@/shared/config/theme";

import { ThemeToggle } from "../../components/ThemeToggle/ThemeToggle";
import { THEME_STORAGE_KEY } from "../../model/theme.constants";
import { subscribeToTheme, toggleTheme } from "../../model/theme-in-effect";
import { fakeDarkScheme } from "../fake-dark-scheme";

const toggle = () => screen.getByRole("button", { name: "Тёмная тема" });
const appliedTheme = () => document.documentElement.getAttribute(THEME_ATTRIBUTE);

// implements FR-8, FR-9 and NFR-5 of ui-polish-and-theme-switcher
describe("ThemeToggle", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  });

  it("switches a light device to dark, and remembers it", async () => {
    fakeDarkScheme(false);
    const user = userEvent.setup();
    render(<ThemeToggle />);
    expect(toggle()).toHaveAttribute("aria-pressed", "false");

    await user.click(toggle());

    expect(toggle()).toHaveAttribute("aria-pressed", "true");
    expect(appliedTheme()).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.cookie).toBe("");
  });

  it("switches back on the second press, after which the device changes nothing", async () => {
    const device = fakeDarkScheme(false);
    const user = userEvent.setup();
    render(<ThemeToggle />);
    await user.click(toggle());

    await user.click(toggle());
    act(() => device.turn(true));

    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    expect(appliedTheme()).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("switches to light on the first press on a dark device", async () => {
    fakeDarkScheme(true);
    const user = userEvent.setup();
    render(<ThemeToggle />);
    expect(toggle()).toHaveAttribute("aria-pressed", "true");

    await user.click(toggle());

    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    expect(appliedTheme()).toBe("light");
  });

  it("starts from the choice the head script applied, whatever the device", () => {
    fakeDarkScheme(false);
    document.documentElement.setAttribute(THEME_ATTRIBUTE, "dark");

    render(<ThemeToggle />);

    expect(toggle()).toHaveAttribute("aria-pressed", "true");
  });

  it("follows the device until a press, writing nothing", () => {
    const device = fakeDarkScheme(false);
    const write = vi.spyOn(Storage.prototype, "setItem");
    render(<ThemeToggle />);

    act(() => device.turn(true));

    expect(toggle()).toHaveAttribute("aria-pressed", "true");
    expect(appliedTheme()).toBeNull();
    expect(write).not.toHaveBeenCalled();
    expect(document.cookie).toBe("");
  });

  it("stops listening when it leaves the page", () => {
    const device = fakeDarkScheme(false);
    const { unmount } = render(<ThemeToggle />);
    expect(device.listenerCount()).toBe(1);

    unmount();

    expect(device.listenerCount()).toBe(0);
  });

  it("tells nothing about a press to a subscriber that has stopped", () => {
    fakeDarkScheme(false);
    const onChange = vi.fn();
    const stop = subscribeToTheme(onChange);

    stop();
    toggleTheme();

    expect(onChange).not.toHaveBeenCalled();
  });

  it("draws the sun for a dark page and the moon for a light one", () => {
    fakeDarkScheme(false);

    const { container } = render(<ThemeToggle />);

    // The sun has a disc; the stylesheet shows each drawing by its class.
    expect(container.querySelector('svg[class*="sun"] circle')).toBeInTheDocument();
    expect(container.querySelector('svg[class*="moon"] circle')).toBeNull();
  });

  it.each(["{Enter}", " "])("switches from the keyboard with %j", async (key) => {
    fakeDarkScheme(false);
    const user = userEvent.setup();
    render(<ThemeToggle />);
    await user.tab();
    expect(toggle()).toHaveFocus();

    await user.keyboard(key);

    expect(toggle()).toHaveAttribute("aria-pressed", "true");
  });

  it("leaves the pressed state off in the server-rendered page, with both icons in it", () => {
    const html = renderToStaticMarkup(<ThemeToggle />);

    expect(html).not.toContain("aria-pressed");
    expect(html.match(/<svg/g)).toHaveLength(2);
  });

  it("still switches, both ways, when the browser refuses storage", async () => {
    fakeDarkScheme(false);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("refused");
    });
    const user = userEvent.setup();
    render(<ThemeToggle />);

    await user.click(toggle());
    expect(toggle()).toHaveAttribute("aria-pressed", "true");
    await user.click(toggle());

    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    expect(appliedTheme()).toBe("light");
  });
});
